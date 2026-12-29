# GigFlow API

Node.js / Express / Mongoose. See the [root README](../README.md) for architecture, security, API routes, replica-set setup, test commands and deployment caveats.

```sh
npm ci
npm test       # isolated replica-set integration tests
npm run seed:demo
npm run demo   # localhost:8019, fictitious test credentials
```

The normal `npm run dev` / `npm start` paths use a separately configured environment. Copy `env.example` to your local environment only if needed. Never commit JWT secrets or MongoDB connection credentials. The application requires a replica set (or sharded MongoDB) for safe transactions and refuses standalone operation.

Test and demo scripts are deliberately restricted to 127.0.0.1:27019. They never use the normal application database. `GET /health` reports readiness, including DB connectivity.
