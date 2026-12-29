# GigFlow

A small, full-stack freelance marketplace: publish a clear project brief, compare proposals, hire one freelancer, and track the work from both sides.

**Portfolio deployment:** https://trygigflow.vercel.app (the public deployment may be an earlier revision; the changes and test results below describe this local working tree, not a newly deployed version).

## What to explore

- Browse projects by category, experience level and budget; literal search and bounded pagination (six projects per page).
- Create a project with title, detailed brief, budget, category, level and deadline.
- One account can act as both client and freelancer. Submit a proposal, review its status, or withdraw while pending.
- The owner can compare proposals and hire exactly one freelancer. Remaining pending bids are rejected.
- Cancel unused listings without deleting proposal history. Review hired freelancers, view public profiles, and track both roles from the dashboard.

## Local demo (no cloud database or account required)

Requirements: Node.js 22 or 24, npm, Docker Desktop/Engine with a running daemon. GigFlow needs a MongoDB replica set for transactions, even locally. Use the isolated loopback port **27019**.

Create a disposable MongoDB 7 replica set:

```sh
docker run --rm -d --name gigflow-local-mongo -p 127.0.0.1:27019:27017 mongo:7 --replSet rs0 --bind_ip_all
docker exec gigflow-local-mongo mongosh --quiet --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]})"
docker exec gigflow-local-mongo mongosh --quiet --eval "db.hello().isWritablePrimary"
```

Wait for the last command to return true. If an isolated MongoDB replica set already occupies 27019, reuse it rather than starting a competing container.

Backend:

```sh
cd backend
npm ci
npm run seed:demo
npm run demo
```

Frontend in a second terminal (PowerShell):

```powershell
cd frontend
npm ci
$env:VITE_API_URL='http://127.0.0.1:8019'
npm run dev -- --host 127.0.0.1 --port 5179 --strictPort
```

For bash, use `VITE_API_URL=http://127.0.0.1:8019 npm run dev -- --host 127.0.0.1 --port 5179 --strictPort`.

Open **http://127.0.0.1:5179**. The seeded accounts and credentials are deliberately fictitious and work only against the local demo database:

| Role | Email | Local demo password |
| --- | --- | --- |
| Client | client@example.test | GigFlow-Demo-2026! |
| Freelancer | freelancer@example.test | GigFlow-Demo-2026! |

The demo seeds a dozen example projects, two proposals on a client listing, and a proposal on another client's listing. The seeder is idempotent and refuses to use any database other than the local demo. It does not overwrite existing proposals. Stop the disposable database when done with `docker stop gigflow-local-mongo` (only if it is the container you started).

## Architecture and invariants

```text
React / Vite + Zustand
       |
REST API (Express, input validation, strictly allowed origins)
       |
Mongoose models: User, Gig, Bid, Review
       |
MongoDB replica set (transactions + unique indexes)
```

A gig transitions `open -> assigned` or `open -> cancelled`. A bid transitions `pending -> hired | rejected | withdrawn`.

Hiring, bid creation and cancellation are multi-document MongoDB transactions. These operations write the same gig document (its revision or lifecycle) so racing transitions are serialized. An interrupted hire is rolled back. A partial unique index provides an independent single-hired-bid-per-gig invariant. Withdrawal performs a conditional update that only matches a pending bid; it cannot overwrite a successful hire. Cancellation preserves the gig and its proposal history. The original unique compound index prevents multiple proposals from the same freelancer on one listing; withdrawn proposals are not re-submitted in this demonstration.

Review creation and aggregate rating updates run in one transaction so simultaneous reviews cannot overwrite a newer summary. Dashboard preview lists are bounded, and totals are calculated separately.

## Authentication, validation and deployment notes

- JWTs live only in an HttpOnly cookie, not local storage or response JSON; `GET /api/auth/me` restores session state. Logout clears the matching cookie. Expiration remains the limit for any stolen token; this demonstration does not add a token-revocation store.
- Configure `FRONTEND_URL` as exact approved origin(s), comma-separated. Cross-origin requests with credentials are restricted and unsafe methods require a trusted origin or explicit client header. Use HTTPS in deployment.
- Use same-site frontend and backend domains where possible. A Vercel frontend and unrelated Render backend may be affected by browsers blocking third-party cookies. Set `COOKIE_SAME_SITE` appropriately and use a same-site reverse proxy/domain arrangement before relying on cross-site authentication in production.
- Public profile, listing and review payloads expose name/profile fields, not email addresses. Owners may only view their own received proposals; freelancers may only read their own proposal for a gig.
- Validate strings, amounts, deadlines, IDs, categories and query shape. Search escapes regex metacharacters; page size is limited to 50. Unhandled DB errors do not expose internal details.
- The production API must use a transaction-capable MongoDB cluster. Before deploying the new partial unique index, audit existing data for multiple hired bids per gig and repair inconsistencies deliberately; no automatic data deletion or migration is performed.
- `GET /health` checks database readiness.

## Testing

With the local replica set on port 27019:

```sh
cd backend
npm test
```

The HTTP integration tests use a fresh, explicitly loopback-only replica-set database, create their own records, and clean only that isolated database. Tests cover authentication and privacy, origin checks, 50 concurrent hire requests, rollback after injected failure, hire/withdraw and bid/hire interleavings, single-hire DB index, cancellation, literal search/pagination, access controls, dashboard counts, validation, concurrent rating updates, and own-bid visibility.

```sh
cd frontend
npm test
npm run lint
npm run build
```

Front-end utility tests cover literal search highlighting, rejecting stale requests and unsafe return paths, and disabled proposal actions for closed/expired listings. CI runs the backend tests against a disposable MongoDB replica set and runs frontend tests, lint and build. No hosting credentials are required for CI.

## API overview

| Method | Path | Access |
| --- | --- | --- |
| POST | /api/auth/register, /api/auth/login, /api/auth/logout | Authentication flow |
| GET | /api/auth/me | Signed-in user |
| GET | /api/gigs, /api/gigs/:id | Public |
| POST / PATCH / DELETE | /api/gigs, /api/gigs/:id | Owner for mutations on an existing listing |
| POST | /api/bids | Signed-in freelancer |
| GET | /api/bids/:gigId | Project owner |
| GET | /api/bids/:gigId/mine | Signed-in freelancer's own proposal |
| PATCH | /api/bids/:bidId/hire, /api/bids/:bidId/withdraw | Owner / proposing freelancer |
| GET / PATCH | GET /api/profile/:userId, GET /api/profile/me/stats, PATCH /api/profile/me | Public profile / own profile |
| POST / GET | /api/reviews, /api/reviews/user/:id, /api/reviews/gig/:id | Eligible client / public review |
| GET | /api/dashboard | Signed-in user |

## Deliberate limits

A focused portfolio marketplace, not a full payment or messaging platform. No money changes hands. Review eligibility is based on a hired bid; project completion and payment settlement are outside scope. Multi-instance distributed rate limiting, password reset/email verification, notification delivery, and production observability are future work. The local demo does not configure or mutate a real database.

## Deployment readiness and evidence

Local verification on MongoDB 7 (disposable replica set): 20 HTTP integration tests, 4 frontend utility tests, lint and production build passed. Additionally a temporary isolated Playwright harness passed 23 browser assertions with both direct API access and a same-origin development proxy, including create, hire, withdraw, cancellation, dashboard, login/reload/logout, mobile filter disclosure and responsive widths. These browser checks are local evidence; they are not a committed Playwright CI suite or a production test.

The public README frontend is https://trygigflow.vercel.app; its publicly served bundle references https://gigflow-n1mx.onrender.com, and both public API health and listings returned HTTP 200 at review. The local Vercel rewrite now targets this API. These URLs do not verify what database or secrets the deployed service uses.

Before release:

1. Check the intended Vercel/Render projects, previous deploy IDs, database backup/snapshot availability, and exact production environment names; use the same-origin rewrite in [frontend/README.md](frontend/README.md).
2. Run the read-only data compatibility check against the disposable demo first:

```powershell
cd backend
$env:GIGFLOW_PREFLIGHT_URI='mongodb://127.0.0.1:27019/gigflow_demo?directConnection=true&replicaSet=rs0'
node scripts/preflight-readonly.js
Remove-Item Env:GIGFLOW_PREFLIGHT_URI
```

For a separately authorized production preflight, provide an explicitly selected application database URI using a read-only database account via GIGFLOW_PREFLIGHT_URI (never echo or paste credentials into documentation), then run `node scripts/preflight-readonly.js --allow-remote-read-only`. The script imports no models, does not create indexes or write records, prints aggregate counts only, and exits non-zero for inconsistencies or an unverified cluster. Inspect duplicate hires, assigned gigs without a hire, hired bids on non-assigned gigs, pending bids on closed gigs, orphan bids and the named index shape. If any count is non-zero or the check fails, stop; repair deliberately with a separately reviewed migration, not automatic deletion. A clean preflight is necessary but not a proof of every production data constraint.
3. In a staging release using a separate transaction-capable database, deploy matching backend and frontend revisions. Verify startup, health, create, proposal, hire, withdrawal, cancellation and dashboard using synthetic accounts. Test same-origin login/reload/logout with third-party cookies blocked. Confirm upstream proxy forwards cookies and does not cache authenticated routes.
4. Schedule a coordinated release. The old and new clients expect different auth/data behavior, so avoid leaving mixed revisions in service. Verify no pending production inconsistencies, then deploy backend and frontend in the same release window. Run public read-only health/list/detail smoke checks first; use approved synthetic accounts for authorized authenticated production smoke tests.
5. Retain the prior Vercel and Render deployment IDs and database backup plan. If health, startup, auth or hiring fails, stop writes and roll back both app deployments together. Code rollback does not undo data/index changes; review any database rollback separately instead of deleting records or dropping indexes blindly.

No production database, hosting dashboard, or deploy operation was performed in preparing this local revision.
