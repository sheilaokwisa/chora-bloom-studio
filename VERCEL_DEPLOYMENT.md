# ChoraNami Vercel deployment

## Configuration

- Deploy the project root as a server-rendered Vite/TanStack Start application, not as a static `dist` website.
- Install dependencies with `bun install --frozen-lockfile` and build with `bun run build`.
- Vercel normally provides `VERCEL=1`; the configuration selects Nitro's `vercel` preset only there. For a local Vercel-target build, explicitly provide `VERCEL=1`.
- Use the **Other** framework preset and leave the output-directory override unset. Nitro generates the Build Output API structure in `.vercel/output`, including the server function and static assets.
- Do not add SPA rewrite rules: nested routes, server functions and image proxy routes require the generated server handler.

## Environment and backend limitation

Public browser configuration: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`.

Server configuration: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Private values must be Vercel server environment variables, never `VITE_*` values or committed source. AI listing checks additionally need their existing AI Gateway server configuration.

The managed Lovable Cloud service-role credential is not available for export. The existing marketplace image proxy and privileged admin handlers require it. Therefore full external-host functionality is **not verified or guaranteed** by the Vercel preset change. Do not replace it with the publishable key or make private buckets public. A supported external backend configuration or supported connection to the managed backend must be established before production approval. Authentication redirect allowlists must also permit the eventual Vercel domain.

## Asset checks performed

- All 38 files in `src/assets` exist with exact case-sensitive filenames: 37 images and the programmes brochure PDF.
- All image files decode and the brochure has a valid PDF signature.
- All local asset imports resolve; no `.asset.json`, `/__l5e/` or Lovable image-hosting references remain in application source.
- Browser checks covered 29 public routes, including all linked club sections and marketplace categories, and all local asset URLs returned HTTP 200.
- The brochure link returned HTTP 200 with PDF bytes; `/favicon.ico` returned HTTP 200.
- No page exceptions, browser console errors or broken rendered images were observed. Navigation cancelled some development prefetch requests; these were not broken rendered images.
- Assets and favicon were not renamed, replaced, deleted or modified.
- Removed relative `og:image`/`twitter:image` values from About, Programs, Gallery and Events. Bundled asset URLs are not valid absolute sharing URLs. No replacement sharing image is claimed; add matching absolute images only after the production origin is known.
- Guardian-uploaded marketplace photos retain the existing approved-product backend proxy. A read-only database check found zero approved products with approved creators and a cover image, so actual uploaded image bytes and Vercel behavior remain unverified.
- Final browser recheck: 29 public routes passed, with no broken images, console errors, page exceptions or failed network requests.
- The automatic project build reported `build OK` at 2026-10-31 06:20:34 UTC. This is a managed project build, not a Vercel-target build.

## Release gate

The preview checks are not a Vercel production-build or deployment result. Confirm a successful Vercel build, then test direct entry and refresh on club sections, marketplace product pages and both image proxy routes on the deployed domain. Verify sign-in redirects and an approved guardian-uploaded photo without weakening access controls. Record the actual production deployment URL before claiming deployment success.