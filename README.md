# HN Predictions

Explore Hacker News forecasts, search by exact `@username`, compare track records, and inspect HN comments and evidence. The prerendered Svelte 5/SvelteKit 3 site is served by Cloudflare Workers Static Assets. API keys are used only by offline maintenance scripts, never by the website.

## Run

Use Bun 1.4.5+.

```sh
bun dev
```

## Build and deploy

```sh
bun fmt
bun run test
bun run build && bun run deploy
```

`bun run build` validates the data and writes `build/`. `bun run deploy` runs `wrangler deploy` once, using `wrangler.jsonc` to publish that directory to `https://hn-predictions.eamag.me/`; it does not build again. Use `bun run deploy:dry` for a no-publish package check.

## Data and scoring

- `data/forecasts.json` contains extracted claims and ratings; `data/evidence/` and `data/reviews.json` contain their source-backed reviews.
- `data/prediction.ts` contains 2,804 rated prediction rows. `data/prediction-reviews.json` contains their rescore overrides, with source links where settled; 2024 labels and explanations remain available for comparison.
- `bun run data` validates all prediction data and writes ignored generated JSON. Dev, build, and tests run it automatically.
- Hit rate is correct divided by correct plus incorrect. Mixed, open, and unresolved rows are excluded. Rankings use 95% Wilson intervals; related forecasts and selection bias can make them too narrow.
