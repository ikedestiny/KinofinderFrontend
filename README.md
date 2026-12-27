# KinoFinder

React 19, Vite, TanStack Query and TMDb. Search movies, series and people, choose filters, save titles and compare Movie Night votes.

## Local development

Use Node 24 and run `npm ci`. Copy .env.example to .env.local and set TMDB_KEY to a TMDb v3 API key. Run `npm run dev -- --host 127.0.0.1 --port 5183`. Vite serves the same /api/catalog handler as the Vercel function. Keep the key server-side. Rotate the key committed in earlier revisions before deploying.

## Verification

Run `npm test`, `npm run lint` and `npm run build`. With the development server running on port 5183, `npm run test:browser` runs Playwright with installed Chrome against live data and writes desktop.png and mobile.png. The recovery test deliberately simulates HTTP 503 responses.

## Hosting

Deploy the repository including api/ on Vercel and set TMDB_KEY in the server environment. A static copy of dist alone lacks the catalog handler. Configure request limits for the public proxy before opening to broad traffic. Check deep links, search and provider results after deployment.

## Optional accounts

Run profiles.sql once in a new Supabase project. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to the project URL and public browser key. Allow the site's /profile redirect in email authentication. Restart Vite or rebuild. Never put a privileged key in VITE variables. Verify with two accounts that each can access only its own snapshot.

The Profile screen offers email sign-in and explicit cloud save and restore. Each operation replaces one snapshot. Local browser data survives sign-out. Use separate browser profiles on shared computers.

## Discovery

Genre choices match any selected genre. Each language is queried separately. Sorting applies to the combined first pages. TV cast with service or runtime filters is limited to the discovered page. Likes influence the featured pick through shared genres. Watched and passed titles disappear from discovery rails. Manage them in Profile.

Prompt search uses a browser LanguageModel when already available and otherwise parses keywords for genres, language and runtime. It displays the filters applied. Movie Night encodes film IDs and votes in the URL fragment. Anyone with the link can read the votes. The second player sees the matches. Localhost links work only on the same machine. Use a hosted URL for remote play.

Catalog and images provided by TMDB. Streaming availability provided by JustWatch.