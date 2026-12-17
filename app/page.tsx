"use client";

import { useState, type FormEvent } from "react";
import type { CheckedClaim, ResearchEvent } from "@/lib/pipeline";

type Done = Extract<ResearchEvent, { type: "done" }>;
type Held = Extract<ResearchEvent, { type: "held" }>;

export default function Page() {
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [total, setTotal] = useState<number | null>(null);
  const [claims, setClaims] = useState<CheckedClaim[]>([]);
  const [held, setHeld] = useState<Held[]>([]);
  const [done, setDone] = useState<Done | null>(null);
  const [error, setError] = useState("");

  async function ask(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setTotal(null);
    setClaims([]);
    setHeld([]);
    setDone(null);
    setError("");
    try {
      const res = await fetch("/api/research", { method: "POST", body: JSON.stringify({ question }) });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? `Request failed (${res.status})`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done: finished } = await reader.read();
        if (finished) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines.filter(Boolean)) {
          const event = JSON.parse(line) as ResearchEvent | { type: "error"; message: string };
          if (event.type === "claims") setTotal(event.total);
          else if (event.type === "claim") setClaims((c) => [...c, event.result]);
          else if (event.type === "held") setHeld((h) => [...h, event]);
          else if (event.type === "done") setDone(event);
          else if (event.type === "error") setError(event.message);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <h1>Claim-checked research agent</h1>
      <p className="muted">Ask a factual question. Each claim in the answer is checked with Webcite before it is shown.</p>
      <form onSubmit={ask}>
        <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Can you see the Great Wall of China from the Moon?" aria-label="Question" required minLength={3} maxLength={500} />
        <button disabled={busy}>{busy ? "Checking" : "Ask"}</button>
      </form>

      {busy && <p className="muted">{total === null ? "Drafting an answer." : `Checking ${total} claims, ${claims.length + held.length} done.`}</p>}
      {error && <p role="alert">{error}</p>}

      {claims.map((c) => (
        <section className="claim" key={c.claim}>
          <p><strong>{c.verdict}</strong>: {c.claim}</p>
          {c.summary && <p className="muted">{c.summary}</p>}
          {c.citations.map((cite, i) => (
            <div className="cite" key={cite.id ?? i}>
              <a href={cite.url} target="_blank" rel="noreferrer">{cite.title || cite.url}</a>{cite.stance ? `, ${cite.stance}` : ""}
              {cite.passage && <blockquote>{cite.passage}</blockquote>}
            </div>
          ))}
        </section>
      ))}
      {held.length > 0 && <p className="muted">{held.length} claims could not be checked and are not shown. Ask again to retry.</p>}

      {done && (
        <>
          <h2>Draft answer</h2>
          <p>{done.answer}</p>
          <p className="muted">{done.checked} claims checked in {(done.ms / 1000).toFixed(0)} seconds.</p>
        </>
      )}
    </main>
  );
}
