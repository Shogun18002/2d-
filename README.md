# THAI2D Intelligence — V1 starter

A public-facing Thailand 2D analytics dashboard built with React/Vite and a Cloudflare Worker + D1 API.

## Important data limitation
This starter is **not connected to live SET data**. It runs in DEMO mode by default and clearly labels sample content. Do not publish sample values as real results. Before enabling public live data, obtain an authorized data source and permission for redistribution. The collector currently records connection status but intentionally does not guess the provider's response schema or scrape unofficial sites.

## Local preview
1. Install Node.js 20 or newer.
2. Open this folder in a terminal.
3. Run `npm install`
4. Run `npm run dev`
5. Open the local URL printed by Vite.

## Deploy to Cloudflare
1. Push this folder to a new GitHub repository.
2. In Cloudflare, create a D1 database named `thai2d-db`.
3. Copy its database ID into `wrangler.toml`, replacing `REPLACE_WITH_YOUR_D1_DATABASE_ID`.
4. In Cloudflare Workers & Pages, create a Worker from your GitHub repository (or deploy with Wrangler).
5. Build command: `npm run build`. Build output directory: `dist`.
6. Apply the D1 migration: `npx wrangler d1 migrations apply thai2d-db --remote`.
7. Ensure the Worker has the D1 binding named `DB` and the static assets binding named `ASSETS`.
8. Keep `DEMO_MODE=true` until an approved data source has been integrated and tested.

## API
- `GET /api/health`
- `GET /api/results`
- `GET /api/statistics`

## Current scope
- Public responsive dashboard
- Results API backed by Cloudflare D1
- Historical record schema and digit/pair frequency statistics
- Frequency-based candidate display with a clear non-guarantee disclaimer
- Scheduled collector scaffold (15-minute weekday schedule, UTC)
- Demo mode guard

## Not yet implemented
- Provider-specific live SET connector and mapping
- Official session/time mapping for Myanmar 2D
- Admin authentication and protected data-entry endpoints
- Production source verification and historical import

These are intentionally not fabricated. Once the exact authorized source and result convention are confirmed, implement the provider adapter and secure admin workflow before switching off demo mode.
