# GigFlow

[![GigFlow checks](https://github.com/AdityaBansal-code/GigFlow/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/AdityaBansal-code/GigFlow/actions/workflows/ci.yml)

GigFlow is a full-stack freelance marketplace. Clients post projects, freelancers submit proposals, and a client hires one freelancer. The main engineering challenge is ensuring that two competing hire requests cannot assign the same project twice.

**[Live marketplace](https://trygigflow.vercel.app/gigs)** · [Architecture](#architecture) · [Engineering decisions](#engineering-decisions) · [Testing and evidence](#testing-and-evidence) · [Run locally](#run-locally)

Built with React, Node.js, Express and MongoDB, and deployed on Vercel and Render. The public marketplace contains fictional projects and does not process payments.

## Recruiter walkthrough

1. Open the live marketplace without signing in. Search or filter the demo projects, switch pages, and inspect a project brief.
2. Run the [isolated local demo](#run-locally) to explore both roles: send a proposal as a freelancer, then review it and hire as a client.
3. Compare the client and freelancer dashboards to see how the proposal status changes. The backend tests use parallel HTTP requests against a disposable MongoDB replica set to check what happens when clients attempt to hire concurrently.

You can browse the live marketplace without an account. Use the local demo to create projects, submit proposals and hire without changing the public demo data.

## What you can do

| Client | Freelancer |
| --- | --- |
| Publish a project with a budget, category, experience level and deadline. | Browse and filter open projects; search by title and send a priced proposal. |
| Review proposals, select one freelancer, or cancel an open listing. | Track pending, withdrawn, rejected and hired proposals. |
| Review a hired freelancer and view project history. | Review project details, profile and dashboard history. |

One account supports both roles. The marketplace uses literal search, category and experience filters, sorting, and six projects per page.

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>React + Zustand"]
    subgraph WEB["Vercel"]
        W["Vite SPA + /api rewrite"]
    end
    subgraph SERVICE["Render"]
        A["Express REST API<br/>Auth, validation, ownership"]
        C["Controllers<br/>Transactions and queries"]
        A --> C
    end
    D[("MongoDB<br/>Replica set")]
    V["Vercel Web Analytics"]

    B -->|"HTTPS + HttpOnly cookie"| W
    W -->|"API proxy"| A
    C -->|"Mongoose / sessions"| D
    B -.->|"Sanitized public pageviews"| V
```

**Frontend:** React 19, Vite, React Router, Axios, Zustand and Tailwind CSS. **Backend:** Node.js, Express and Mongoose. **CI:** GitHub Actions with a disposable MongoDB 7 replica set.

| Directory | Responsibility |
| --- | --- |
| [frontend/src](frontend/src) | Routes, pages, UI, auth state and the API client |
| [backend/src](backend/src) | REST routes, validation, auth middleware, controllers, models and transactions |
| [backend/tests](backend/tests) | Disposable replica-set HTTP integration suite |
| [frontend/tests](frontend/tests) | Browser-facing utility regression tests |
| [.github/workflows/ci.yml](.github/workflows/ci.yml) | Repeatable install, tests, lint and build |

## Engineering decisions

### Project and proposal lifecycle

```mermaid
flowchart LR
    subgraph GIG["Project status"]
        G0["Open"] -->|"Hire one pending proposal"| G1["Assigned"]
        G0 -->|"Owner cancels"| G2["Cancelled"]
    end
    subgraph BID["Proposal status"]
        P0["Pending"] -->|"Selected"| P1["Hired"]
        P0 -->|"Not selected / gig cancelled"| P2["Rejected"]
        P0 -->|"Freelancer withdraws"| P3["Withdrawn"]
    end
    G1 -.->|"Same transaction"| P1
    G1 -.->|"Reject other pending proposals"| P2
    G2 -.->|"Reject pending proposals"| P2
```

These state changes keep the proposal history intact. An expired deadline does not change the stored project status, but it prevents new proposals and hiring.

### Preventing a double hire

```mermaid
sequenceDiagram
    actor Client
    participant API as Express API
    participant DB as MongoDB replica set

    Client->>API: PATCH /api/bids/:bidId/hire
    API->>DB: Begin transaction
    API->>DB: Read gig and bid, verify owner and eligibility
    API->>DB: Atomically claim open gig and increment revision
    alt Claim succeeds
        API->>DB: Mark selected bid hired
        API->>DB: Reject other pending bids
        API->>DB: Commit
        DB-->>API: Majority-acknowledged commit
        API-->>Client: 200 Assigned
    else Competing update or failure
        DB-->>API: Retry transient transaction or roll back
        API-->>Client: Conflict / error if not recoverable
    end
```

- [Hiring](backend/src/controllers/hiringController.js), proposal creation and cancellation use MongoDB transactions with snapshot reads and majority writes. Each operation also updates the same gig document and increments its revision. If two requests conflict, the transaction retries against the latest committed state.
- A [partial unique index on hired bids](backend/src/models/Bid.js) independently enforces **at most one hired freelancer per gig**. The unique gig/freelancer index prevents duplicate proposals.
- Withdrawal only changes a pending bid. A failed hire rolls back both the assignment and proposal changes. Cancelling an open project preserves its proposal history.
- Review creation and rating aggregation run in the same transaction. Dashboard totals are calculated independently of the bounded preview lists.

### Security and privacy

- JWTs stay in an HttpOnly cookie. Use `NODE_ENV=production` and `COOKIE_SAME_SITE=lax` with the same-origin Vercel proxy so it is Secure and SameSite=Lax. No token is returned in JSON or stored in localStorage. `GET /api/auth/me` restores sessions; logout clears the matching cookie.
- Vercel proxies `/api` requests to Render, avoiding reliance on third-party cookies. The API enforces a trusted-origin allowlist and checks unsafe requests, ownership and access permissions.
- Public listing, profile and review responses do not expose account email addresses. Input is validated, search escapes regex characters, and API page size is bounded to 50. API and failed-authentication requests have per-process rate limits.
- Vercel Web Analytics collects public pageviews only: query parameters and fragments are removed, project IDs are replaced by a generic detail path, and authentication, profile, dashboard and private-workspace routes are excluded.

## Testing and evidence

| Verification | Scope | Evidence |
| --- | --- | --- |
| Backend HTTP integration | Isolated MongoDB replica set | 20 tests, including 50 concurrent hire requests with one winner; rollback and competing bid, withdrawal and hiring actions; ownership, auth, input and review aggregation |
| Frontend utilities | Node test runner | 6 tests: literal highlighting, latest-request handling, safe redirects, closed-project eligibility and analytics redaction |
| Frontend build | ESLint + Vite | Local checks passed; repeated in GitHub Actions (see CI badge above) |
| Browser smoke | Isolated local demo | Creation, proposal submission/withdrawal, hiring, cancellation, reviews, responsive pagination and cookie session flow |
| Production smoke | Live public listing and analytics | Public listing and redacted analytics verified. No authenticated production write or load test claimed |

The [CI workflow](.github/workflows/ci.yml) reproduces backend and frontend tests, lint and build without hosting credentials. The 50-request test checks that only one hire succeeds; it does not measure production throughput or latency. Browser smoke checks were run locally and are not a committed Playwright CI suite.

## Run locally

No cloud account or production database is required. Use Node.js 22 or 24, npm, and Docker Desktop/Engine. MongoDB transactions require a replica set.

### 1. Start an isolated MongoDB 7 replica set

```sh
docker run --rm -d --name gigflow-local-mongo -p 127.0.0.1:27019:27017 mongo:7 --replSet rs0 --bind_ip_all
docker exec gigflow-local-mongo mongosh --quiet --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]})"
docker exec gigflow-local-mongo mongosh --quiet --eval "db.hello().isWritablePrimary"
```

If the container is still starting, wait for MongoDB to answer `docker exec gigflow-local-mongo mongosh --quiet --eval "db.adminCommand({ping:1}).ok"`, then initialize the replica set. Wait for the final readiness command to return `true`. If a disposable GigFlow replica set is already listening on port 27019, reuse it rather than starting another container.

### 2. Run the API and seed the demo

```sh
cd backend
npm ci
npm run seed:demo
npm run demo
```

The seeder creates sample projects and proposals, then prints credentials for two fictional local accounts. It can be run again without duplicating fixtures and refuses to connect to a non-local demo database.

### 3. Run the frontend in a second terminal

PowerShell:

```powershell
cd frontend
npm ci
$env:VITE_API_URL='http://127.0.0.1:8019'
npm run dev -- --host 127.0.0.1 --port 5179 --strictPort
```

Bash: `VITE_API_URL=http://127.0.0.1:8019 npm run dev -- --host 127.0.0.1 --port 5179 --strictPort`.

Open **http://127.0.0.1:5179/gigs**. Sign in using the local demo accounts from the seeder output:

1. As a freelancer, open a project and send or withdraw a proposal.
2. As a client, review the proposals on your own project and hire one freelancer.
3. Check the corresponding status and history in both dashboards.

When finished, stop the dev servers and run `docker stop gigflow-local-mongo` only if you started that disposable container.

## Reproduce the tests

Start the isolated replica set above, then run:

```sh
cd backend
npm ci
npm test
```

```sh
cd frontend
npm ci
npm test
npm run lint
npm run build
```

The backend suite refuses remote hosts and creates a uniquely named test database on loopback port 27019, then removes only that database. It does not use the live application database. The frontend utility suite and build do not require the database.

## API overview

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Authentication flow |
| GET | `/api/auth/me` | Signed-in user |
| GET | `/api/gigs`, `/api/gigs/:id` | Public |
| POST / PATCH / DELETE | `/api/gigs`, `/api/gigs/:id` | Signed-in user; owner for an existing listing |
| POST | `/api/bids` | Signed-in freelancer |
| GET | `/api/bids/:gigId` | Project owner |
| GET | `/api/bids/:gigId/mine` | Signed-in freelancer's own proposal |
| PATCH | `/api/bids/:bidId/hire`, `/api/bids/:bidId/withdraw` | Owner / proposing freelancer |
| GET / PATCH | `/api/profile/:userId`, `/api/profile/me/stats`, `/api/profile/me` | Public profile / own profile |
| POST / GET | `/api/reviews`, `/api/reviews/user/:id`, `/api/reviews/gig/:id` | Eligible client / public review |
| GET | `/api/dashboard` | Signed-in user |

## Deployment

The live frontend uses the [Vercel API rewrite](frontend/vercel.json) to call the Render backend using the same origin. The production build uses `VITE_API_URL=/`. Set the backend's `NODE_ENV=production`, exact `FRONTEND_URL`, `COOKIE_SAME_SITE=lax`, and private MongoDB/JWT environment values. The backend requires a transaction-capable MongoDB cluster; it rejects standalone MongoDB at startup. `GET /health` reports readiness. See [frontend deployment notes](frontend/README.md) and [backend setup](backend/README.md).

Before a coordinated release:

1. Verify the intended hosting projects, environment configuration, previous deploy IDs and backup/recovery plan.
2. Run the read-only data compatibility check against the local demo:

   ```powershell
   cd backend
   $env:GIGFLOW_PREFLIGHT_URI='mongodb://127.0.0.1:27019/gigflow_demo?directConnection=true&replicaSet=rs0'
   node scripts/preflight-readonly.js
   Remove-Item Env:GIGFLOW_PREFLIGHT_URI
   ```

   For a separately authorized production preflight, provide an explicit application database URI using a read-only account in `GIGFLOW_PREFLIGHT_URI` and run `node scripts/preflight-readonly.js --allow-remote-read-only`. It reports aggregate compatibility counts and index shape; it does not write records or create indexes. Stop on an unexpected result and review a migration separately.
3. Test matching frontend and backend revisions against an isolated staging database. Verify health, cookie-based authentication and full proposal/hiring flows, including the proxy when third-party cookies are blocked.
4. Coordinate frontend and API deployment and verify public health/listing routes first. Run authenticated production smoke tests only with approved synthetic accounts and records. Roll back both application deploys if necessary; database/index changes require their own recovery plan.

## Deliberate limits

GigFlow does not handle payments or messaging. A hired proposal makes the client eligible to submit a review, but that does not mean the project was completed or paid for. Project completion and settlement are outside the current scope. Distributed rate limiting, email verification/password reset, notification delivery and deeper operational observability remain future work. Logging out clears the browser cookie but does not revoke an already stolen JWT before its expiration.
