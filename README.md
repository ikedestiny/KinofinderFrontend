# KinoFinder

React 19, Vite, TanStack Query and TMDb. Search movies, series and people, choose filters, save titles and compare Movie Night votes.

## Local development

Use Node 24 and run `npm ci`. Copy .env.example to .env.local and set TMDB_KEY to a TMDb API read access token or v3 API key. Run `npm run dev -- --host 127.0.0.1 --port 5183`. Vite serves the same /api/catalog handler as the Vercel function. Keep the key server-side. Rotate the key committed in earlier revisions before deploying.

## Verification

Run `npm test`, `npm run lint` and `npm run build`. With the development server running on port 5183, `npm run test:browser` runs Playwright with installed Chrome against live data and writes desktop.png and mobile.png. The recovery test deliberately simulates HTTP 503 responses.

## Hosting

Deploy the repository including api/ on Vercel and set TMDB_KEY in the server environment. A static copy of dist alone lacks the catalog handler. Configure request limits for the public proxy before opening to broad traffic. Check deep links, search and provider results after deployment.

## Accounts and Movie Night

This version uses a Node API with libSQL. By default the local server stores its database at ~/.kinofinder.db outside the site directory. Register a username and password from Profile. Guest lists remain browser-local and separate from account data. Signed-in edits save automatically. Other open clients check for changes every four seconds. Simultaneous changes to the same entry use the last save. No password recovery service is configured.

Movie Night needs no account. Create a room and share the invitation. A second browser joins explicitly. Each browser retains a private seat key. Only progress and mutual picks are returned to the other player. Polling runs every 1.5 seconds and access expires after 24 hours. Test localhost with a separate browser profile. Remote invitations require hosting.

For Vercel, configure TURSO_DATABASE_URL and TURSO_AUTH_TOKEN for a private libSQL database. The API initializes tables and refuses ephemeral database storage on Vercel. Local test accounts are not migrated. Configure durable rate limits, HTTPS, backups and account recovery before a public launch. Test the deployed functions and cold start in staging. Run npm run test:accounts against a development database only. It creates a random test account. The Yandex tab test intercepts the external request.

## Discovery

The semantic API runs quantized Xenova/all-MiniLM-L6-v2 through Transformers.js on the server. It fetches model files on first use and ranks candidate summaries by similarity. No paid inference API is needed. The first download needs internet. Verify native ONNX runtime packaging, memory, writable cache and request timeouts on your host. If inference is unavailable, filters and catalog ordering remain available. Prompts can include a reference such as “like Interstellar but under two hours”. Results are limited to candidate pages and are not guaranteed to satisfy every nuance.

Watch opens a Yandex search in a separate tab. Results are external and unverified. Provider listings remain under Where to watch.

Catalog and images provided by TMDB. Streaming availability provided by JustWatch.
