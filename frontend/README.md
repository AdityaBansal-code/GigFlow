# GigFlow frontend

React 19, Vite, React Router, Zustand, Axios and Tailwind CSS. The UI stores filters in the URL, paginates project listings and lets users manage their proposals and client projects from one account.

For the product walkthrough, architecture, security and local demo setup, see the [root README](../README.md). Try the [live public marketplace](https://trygigflow.vercel.app/gigs) without signing in.

## Local preview

Start the isolated API and seed the fictional demo from the root setup. In this directory:

```powershell
npm ci
$env:VITE_API_URL='http://127.0.0.1:8019'
npm run dev -- --host 127.0.0.1 --port 5179 --strictPort
```

Open http://127.0.0.1:5179/gigs. The local API permits the local preview origin; the frontend sends cookies for authenticated requests. No token is saved in script-readable storage.

## Checks

```sh
npm test
npm run lint
npm run build
```

The six utility tests cover search highlighting, outdated responses, safe redirects, eligibility to bid on a closed project and analytics redaction. See the root [testing evidence](../README.md#testing-and-evidence) for the scope of local and live verification.

## Production deployment

Vercel builds the SPA with `npm ci` and `npm run build` from this directory, publishing `dist`. The browser sends API requests to the same Vercel origin. Vercel forwards them to Render before applying the client-side routing fallback. The [checked-in Vercel configuration](vercel.json) is:

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://gigflow-n1mx.onrender.com/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

Set `VITE_API_URL=/` or leave it unset to use relative API paths. Remove stale explicit direct-host build variables; those override the default. Configure the matching backend:

| Environment | Value |
| --- | --- |
| `FRONTEND_URL` | Exact deployed frontend origin, e.g. `https://trygigflow.vercel.app` |
| `COOKIE_SAME_SITE` | `lax` |
| `NODE_ENV` | `production` |

Keep the backend JWT and database credentials in the backend host only. The proxy should preserve `Set-Cookie`, `Cookie` and trusted `Origin` headers and must not cache authenticated responses. Verify registration, login, reload/session restoration, proposal access and logout with an authorized test account before promoting future releases. Passing the build does not verify live authentication.

## Public analytics

Vercel Web Analytics runs only in production builds. The [sanitizer](src/utils/analytics.js) accepts anonymous public marketplace pageviews. It removes query parameters and fragments, replaces project IDs with a generic detail path, and excludes authentication, profile, dashboard and unknown routes. No custom events or individual project IDs are sent by this integration.
