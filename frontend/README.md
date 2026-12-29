# GigFlow frontend

React 19, Vite, React Router, Zustand, Axios and Tailwind CSS. The marketplace uses project-specific navigation, literal search, shareable filters, paginated listings, a proposal workflow and a two-role dashboard.

For the isolated local demo (PowerShell), start the API using the [root README](../README.md), then:

```powershell
npm ci
$env:VITE_API_URL='http://127.0.0.1:8019'
npm run dev -- --host 127.0.0.1 --port 5179 --strictPort
```

```sh
npm test
npm run lint
npm run build
```

Cookies carry authenticated sessions; no token is saved in script-readable storage. Configure the frontend API origin and backend CORS allowlist together. Production cross-site cookie delivery may require a same-site hosting arrangement; a local build is not a deployment.

## Same-origin production cookie configuration (recommended)

The public frontend and an unrelated Render API hostname form a cross-site cookie context. Do not rely on third-party cookies. Before deploying, confirm that this is still your intended production project. The local Vercel configuration now places the API rewrite before the single-page app fallback:

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://gigflow-n1mx.onrender.com/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

The public https://trygigflow.vercel.app bundle was verified to reference this API host; the repository About link points to a different older deployment. Set frontend build variable `VITE_API_URL=/` so the browser calls same-origin /api routes; the direct backend origin remains supported for local development. Set backend `FRONTEND_URL=https://YOUR-FRONTEND-HOST`, `COOKIE_SAME_SITE=lax`, and `NODE_ENV=production`; keep the existing JWT secret private. The proxy must preserve Set-Cookie, Cookie and trusted Origin headers, and must not cache authenticated API responses. Verify registration, login, reload/me, proposal and logout in a clean browser that blocks third-party cookies before promoting the release. The production default is relative API paths. Explicit Vercel build variables take precedence, so remove any stale direct-host value or set it to /. This configuration exists only in the local Git working tree and has not been deployed.
