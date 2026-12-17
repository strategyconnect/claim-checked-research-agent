import { z } from "zod";
import { resolveModel } from "@/lib/model";
import { research, webciteVerifier, type ResearchEvent } from "@/lib/pipeline";

export const maxDuration = 300;

const body = z.object({ question: z.string().trim().min(3).max(500) });

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Send { question } of 3 to 500 characters." }, { status: 400 });
  if (!process.env.WEBCITE_API_KEY) return Response.json({ error: "WEBCITE_API_KEY is not set on the server." }, { status: 500 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (event: ResearchEvent | { type: "error"; message: string }) =>
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      try {
        await research({
          question: parsed.data.question,
          model: resolveModel(),
          verify: webciteVerifier(),
          maxClaims: Number(process.env.MAX_CLAIMS) || 5,
          emit,
        });
      } catch (error) {
        emit({ type: "error", message: error instanceof Error ? error.message : "Research failed" });
      }
      controller.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
}
