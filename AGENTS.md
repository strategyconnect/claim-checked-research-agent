# AGENTS.md

Next.js 16 app on the Vercel AI SDK 7. One page, one route.

## Commands

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
npm start          # after build
npm run smoke -- "The Great Wall of China is visible from the Moon with the naked eye."
```

`smoke` runs the pipeline with a scripted model, so it needs only `WEBCITE_API_KEY` and spends 4 Webcite credits per claim.

## Environment

Names are in `.env.example`. Put values in `.env.local`, which git ignores. Never print, log or commit a key.

## Layout

- `app/page.tsx`: the page. Reads the NDJSON stream and renders each checked claim.
- `app/api/research/route.ts`: POST `{ question }`, streams events.
- `lib/pipeline.ts`: answer, extract claims, verify each claim with `verifyClaim` from `webcite-ai-sdk`.
- `lib/model.ts`: model id and provider choice.

## Rules

- Keep the app to one page and one route.
- A claim is shown only after Webcite has checked it.
- Do not add a second verification path next to `verifyClaim`.
