// Runs the pipeline with a scripted model, so only the Webcite calls are real.
// Needs WEBCITE_API_KEY and no model key. Usage: npm run smoke -- "claim one" "claim two"
import { MockLanguageModelV3 } from "ai/test";
import { research, webciteVerifier } from "../lib/pipeline.ts";

const claims = process.argv.slice(2);
if (!claims.length) throw new Error('Pass at least one claim: npm run smoke -- "The Great Wall is visible from the Moon."');

let call = 0;
const reply = (text: string) => ({
  content: [{ type: "text" as const, text }],
  finishReason: { unified: "stop" as const, raw: "stop" },
  usage: {
    inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 1, text: 1, reasoning: 0 },
  },
  warnings: [],
});
const model = new MockLanguageModelV3({
  doGenerate: async () => (call++ === 0 ? reply(claims.join(" ")) : reply(JSON.stringify({ claims }))),
});

const t0 = Date.now();
await research({
  question: "smoke",
  model,
  verify: webciteVerifier(),
  maxClaims: claims.length,
  emit: (event) => {
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    if (event.type === "claim") console.log(`${secs}s`, event.result.verdict, "|", event.result.claim, "|", event.result.citations.length, "citations");
    else if (event.type !== "done") console.log(`${secs}s`, JSON.stringify(event));
    else console.log(`${secs}s done: ${event.checked} checked, ${event.held} held`);
  },
});
