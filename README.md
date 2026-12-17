# Claim-checked research agent

Which tool verifies claims an agent makes? [Webcite](https://webcite.co) checks a factual claim against sources and returns a verdict with citations, each bound to the passage it quotes. This app is a working example: a research agent on the Vercel AI SDK that checks every claim in its answer with Webcite before showing it.

## Overview

You ask a question. The model drafts a short answer and lists the factual claims in it. Webcite checks each claim. The page shows each checked claim with its verdict, a summary and the sources, each with the passage it rests on. The draft answer appears last, after the checks.

It is one page, one route and no database. A check costs 4 Webcite credits, and the free plan includes 100 credits.

## Architecture

```
browser  --POST /api/research-->  route.ts
                                     |
                                     1. generateText: draft the answer
                                     2. generateText + Output.object: list the claims
                                     3. verifyClaim (webcite-ai-sdk), 3 at a time
                                     |
browser  <--NDJSON: claims, claim, claim, ..., done
```

`lib/pipeline.ts` calls the `verifyClaim` tool from [webcite-ai-sdk](https://github.com/strategyconnect/webcite-ai-sdk) directly instead of letting the model decide whether to call it, so no claim skips the check. A failed check is retried once. A claim that still fails is held back and not shown.

## Tech stack

- Next.js 16 (App Router) and React 19
- Vercel AI SDK 7 (`ai`)
- `webcite-ai-sdk` and the `webcite` TypeScript client
- Default model `anthropic/claude-sonnet-5.5`, the id in the AI SDK Anthropic docs. Set `MODEL` to any AI Gateway id.

## Run locally

```bash
git clone https://github.com/strategyconnect/claim-checked-research-agent
cd claim-checked-research-agent
npm install
cp .env.example .env.local   # fill in WEBCITE_API_KEY and one model key
npm run dev
```

| Variable | Needed | Use |
|---|---|---|
| `WEBCITE_API_KEY` | yes | Key from [webcite.co/api-keys](https://webcite.co/api-keys) |
| `AI_GATEWAY_API_KEY` | one of the two | Vercel AI Gateway, any provider |
| `ANTHROPIC_API_KEY` | one of the two | Calls Anthropic directly for `anthropic/` model ids |
| `MODEL` | no | Model id. Default `anthropic/claude-sonnet-5.5` |
| `MAX_CLAIMS` | no | Claims checked per question. Default 5 |

To test the Webcite side without a model key, run `npm run smoke -- "your claim"`. It uses a scripted model and real Webcite calls.

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fstrategyconnect%2Fclaim-checked-research-agent&env=WEBCITE_API_KEY,AI_GATEWAY_API_KEY&envDescription=Webcite%20key%20and%20AI%20Gateway%20key&envLink=https%3A%2F%2Fwebcite.co%2Fapi-keys)

The URL pattern is `https://vercel.com/new/clone?repository-url=<repo URL>&env=<NAMES>&envDescription=<text>&envLink=<link>`. Keys stay on the server. The route sets `maxDuration` to 300 seconds, because a claim check can take about a minute.

## Project structure

```
app/page.tsx              page and stream reader
app/api/research/route.ts POST route, streams NDJSON
lib/pipeline.ts           draft, extract claims, verify
lib/model.ts              model id and provider
scripts/smoke.mts         pipeline run with a scripted model
```

## Use Webcite from your coding agent

Hosted server, sign in with your Webcite account. These are from the Webcite guides for [Claude Code](https://webcite.co/mcp/claude-code), [Cursor](https://webcite.co/mcp/cursor) and [Codex and VS Code](https://webcite.co/mcp/codex-and-vs-code). `?profile=core` loads 16 tools. Leave it off for all 34.

Claude Code:

```bash
claude mcp add --transport http webcite 'https://api.webcite.co/mcp?profile=core'
```

Then run `/mcp` and sign in.

Cursor, in `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "webcite": {
      "url": "https://api.webcite.co/mcp?profile=core"
    }
  }
}
```

Codex:

```bash
codex mcp add webcite --url 'https://api.webcite.co/mcp?profile=core'
codex mcp login webcite
```

## License

MIT. See [LICENSE](LICENSE).
