# NOVA Cloudflare deployment checklist

Follow these steps in order. Do not deploy to production until the security checklist is reviewed.

## 1. Create Cloudflare resources

- [ ] Sign in to the Cloudflare account that will own NOVA.
- [ ] From `backend/cloudflare`, run `npm install`.
- [ ] Run `npx wrangler login`.
- [ ] Run `npx wrangler d1 create nova-db`.
- [ ] Copy the returned database ID into `wrangler.toml`.
- [ ] Confirm the Workers AI service is enabled for the account and that the configured model is available.

## 2. Apply database migration

- [ ] Run `npm run db:local` for local development.
- [ ] Run `npm run db:remote` to create the remote schema.
- [ ] Keep a backup/export before future schema changes.

## 3. Configure and deploy Worker

- [ ] Set `ALLOWED_ORIGIN` to the exact app origin; never use `*` for production.
- [ ] Confirm `AI_MODEL` is supported in the account.
- [ ] Run `npm run typecheck`.
- [ ] Run `npm run deploy`.
- [ ] Open the Worker URL plus `/health`; expect JSON with status `ok`.

## 4. Connect the mobile client

- [ ] Set `EXPO_PUBLIC_NOVA_API_URL` to the deployed Worker URL in the mobile build environment.
- [ ] Rebuild/restart the Expo app after changing the environment variable.
- [ ] Register a test account and confirm it can sign in again.
- [ ] Send a test prompt and confirm the response comes from Workers AI.
- [ ] Confirm a second account cannot access the first account's conversation.

## 5. Before public release

- [ ] Add rate limiting and abuse protection to registration, login and chat.
- [ ] Add email verification, password reset and session revocation/logout.
- [ ] Add automated tests for auth, ownership isolation, validation and AI failures.
- [ ] Configure monitoring, alerting, retention policy and D1 backups.
- [ ] Review Cloudflare pricing/quotas and privacy obligations.
- [ ] Implement chat history retrieval in the mobile app.
- [ ] Implement task APIs only after approval and audit-log semantics are defined.

**Current limitation:** creating these files in GitHub does not create Cloudflare resources or deploy the Worker. Those actions require access to the user's Cloudflare account and confirmation of the D1 database ID.
