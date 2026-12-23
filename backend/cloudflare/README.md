# NOVA AI — Cloudflare API

This Worker provides the first server-side mobile chat slice: account registration/login, bearer sessions, per-user conversation ownership, D1 message persistence, and Cloudflare Workers AI responses.

## Architecture

- **Workers**: HTTPS API runtime (TypeScript; no desktop automation dependencies).
- **D1**: SQLite-compatible database for users, sessions, conversations and messages.
- **Workers AI**: model inference through the server-side AI binding. Provider credentials are not shipped to the app.
- **Existing Freefall brain**: remains untouched. It is a desktop automation runtime and is not imported into this Worker. A later isolated worker/adapter is needed for safe remote browser and task execution.

## Configure Cloudflare

Install Node.js 20+ and run from this folder:

```bash
npm install
npx wrangler login
npx wrangler d1 create nova-db
```

Copy the D1 database ID from the create output into `wrangler.toml` in place of `REPLACE_WITH_CLOUDFLARE_D1_DATABASE_ID`.

Apply schema locally and remotely:

```bash
npm run db:local
npm run db:remote
```

Set `ALLOWED_ORIGIN` to the exact production app origin when known. For Expo Go development, set it to the Expo origin shown by your dev environment; do not use wildcard CORS for production. Deploy:

```bash
npm run deploy
```

Then set the mobile app's `EXPO_PUBLIC_NOVA_API_URL` to the deployed Worker URL.

## Workers AI model

The Worker uses `AI_MODEL` from Wrangler vars. Confirm the model is currently available in your Cloudflare account before deployment; change that variable to a supported text-generation model if needed. Workers AI usage is subject to Cloudflare's current quotas and pricing; do not assume unlimited free inference.

## API

- `GET /health`
- `POST /api/v1/auth/register` — `{email,password}`, password 10–128 chars
- `POST /api/v1/auth/login` — `{email,password}`
- `GET /api/v1/auth/me` — Bearer token
- `POST /api/v1/conversations` — Bearer token
- `POST /api/v1/conversations/:id/messages` — `{content}`, Bearer token

Sessions expire after 30 days. Passwords are PBKDF2-SHA256 salted hashes; only SHA-256 hashes of random session tokens are stored. Conversation queries are scoped to the authenticated user.

## Security and production gaps

This is an initial backend slice, not a production security certification. Before public launch add email verification, password reset, abuse/rate limiting, login throttling, session revocation/logout, monitoring, backups, and automated security tests. Configure CORS to the exact trusted origin. Use Cloudflare secrets for any future external provider credentials. Do not expose Worker secrets through `EXPO_PUBLIC_*`.

## Important

The current mobile app needs the matching auth UI/token storage integration before this API can be used end-to-end. No live Cloudflare resources have been created by committing these files; the account owner must create the D1 database and deploy the Worker.
