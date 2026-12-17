import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import { webciteTools } from "webcite-ai-sdk";

export type Citation = { id?: string; url?: string; title?: string; stance?: string; passage?: string };

export type CheckedClaim = {
  claim: string;
  verdict: string;
  summary?: string;
  citations: Citation[];
  credits?: number;
};

export type ResearchEvent =
  | { type: "claims"; total: number }
  | { type: "claim"; result: CheckedClaim }
  | { type: "held"; claim: string; reason: string }
  | { type: "done"; answer: string; checked: number; held: number; ms: number };

type Verifier = (claim: string) => Promise<CheckedClaim>;

const CONCURRENCY = 3;

/** The verifyClaim tool from webcite-ai-sdk, called directly instead of through the model. */
export function webciteVerifier(): Verifier {
  const { verifyClaim } = webciteTools();
  return async (claim) => {
    const out = await verifyClaim.execute!({ claim }, { toolCallId: "verify", messages: [], context: {} });
    return { ...(out as Omit<CheckedClaim, "claim">), claim, citations: (out as CheckedClaim).citations ?? [] } as CheckedClaim;
  };
}

async function withRetry<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch {
    await new Promise((r) => setTimeout(r, 1500));
    return run();
  }
}

export async function extractClaims(model: LanguageModel, answer: string, max: number): Promise<string[]> {
  const { output } = await generateText({
    model,
    output: Output.object({ schema: z.object({ claims: z.array(z.string().min(1)) }) }),
    system:
      "List the checkable factual claims in the text, one self-contained sentence each, with names, " +
      `dates and figures spelled out. Skip opinions and advice. At most ${max}, most important first.`,
    prompt: answer,
  });
  return output.claims.slice(0, max);
}

export async function research(opts: {
  question: string;
  model: LanguageModel;
  verify: Verifier;
  maxClaims: number;
  emit: (event: ResearchEvent) => void;
}): Promise<void> {
  const started = Date.now();
  const { question, model, verify, maxClaims, emit } = opts;

  const { text: answer } = await generateText({
    model,
    system: "Answer the question in a short factual paragraph. State concrete facts, with names, dates and figures.",
    prompt: question,
  });
  const claims = await extractClaims(model, answer, maxClaims);
  emit({ type: "claims", total: claims.length });

  const queue = [...claims];
  let checked = 0;
  let held = 0;
  const worker = async () => {
    for (let claim = queue.shift(); claim; claim = queue.shift()) {
      try {
        emit({ type: "claim", result: await withRetry(() => verify(claim)) });
        checked += 1;
      } catch (error) {
        held += 1;
        emit({ type: "held", claim, reason: error instanceof Error ? error.message : "Webcite call failed" });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, claims.length) }, worker));
  emit({ type: "done", answer, checked, held, ms: Date.now() - started });
}
