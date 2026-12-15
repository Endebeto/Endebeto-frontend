# Endebeto frontend (Vite + React)

**Deployment:** This directory is the **root of the frontend GitHub repository** (`package.json`, `vercel.json` and `netlify.toml` at the repo root—not under `endebeto-frontend/` on the remote).

## Deployment

Both hosting configs are kept and must stay deployable:

- **Vercel (primary):** [vercel.json](vercel.json) (SPA rewrites + headers) and [middleware.ts](middleware.ts) (same-origin `/api` proxy, link previews, CSP report collector).
- **Netlify (secondary):** [netlify.toml](netlify.toml), [netlify/edge-functions/](netlify/edge-functions) and `public/_redirects`, which `npm run prebuild` writes ([scripts/write-netlify-redirects.mjs](scripts/write-netlify-redirects.mjs)).

If one platform is retired, delete its files in one change (for Netlify: `netlify.toml`, `netlify/`, the prebuild script and the `@netlify/edge-functions` dev dependency).

Security headers (CSP, HSTS, …) and the Vercel SPA rewrite come from one source, [scripts/deploy-config.mjs](scripts/deploy-config.mjs). Edit that file, then run `npm run deploy-config` to regenerate `vercel.json` and the generated block in `netlify.toml`. CI runs `npm run check:deploy-config` and fails if they drift. The CSP is report-only; violations are logged by the `/csp-report` edge handler on either host. Switch `CSP_ENFORCE` to `true` once staging reports are clean.

- Env template: [.env.example](.env.example). Set `VITE_API_URL` per environment (staging vs production APIs), and `SITE_URL` (or rely on the host's own `URL` / `VERCEL_PROJECT_PRODUCTION_URL`) so `og:image` is absolute.
- Full staging/production guide (includes backend repo + Render): [../docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md) (from the parent workspace that contains both folders)

## Local development

`npm run dev` serves on `http://localhost:8080` and proxies `/api` to `VITE_DEV_API_ORIGIN` (default `http://localhost:3000`). It listens on loopback only; set `DEV_HOST=0.0.0.0` to open it to your LAN.
