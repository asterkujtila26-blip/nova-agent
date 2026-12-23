# NOVA AI Mobile

Expo + React Native + TypeScript app for iOS and Android.

## Current status

This is the first mobile client scaffold: navigation, dark NOVA UI, chat composer, task/settings screens, and a typed API client. It deliberately does not fabricate assistant answers or task results.

The existing Freefall brain is a desktop client-brain WebSocket service, not yet the authenticated mobile HTTP API. The chat API calls below will return errors until the backend is implemented and deployed.

## Run locally

Requirements: Node.js 20.19+ and npm.

```bash
cd mobile
npm install
```

Create `.env` from the example:

```bash
cp .env.example .env
```

Set `EXPO_PUBLIC_NOVA_API_URL` to the base URL of the NOVA API, then:

```bash
npm run start
```

Open the QR code with Expo Go. Do not put provider API keys in this app or in `EXPO_PUBLIC_*` variables; Expo public variables are bundled into the client.

## API contract expected by the current chat screen

- `GET /health` → `{ "status": "ok" }`
- `POST /api/v1/conversations` → `{ "id": "conversation-id" }`
- `POST /api/v1/conversations/{id}/messages` with `{ "content": "..." }` → `{ "message": { "role": "assistant", "content": "..." } }`

These endpoints are a client contract only; the server implementation is a subsequent step. Authentication must be added before exposing user data or agent actions.

## Important platform boundary

iOS does not allow unrestricted control of other apps. The mobile product should use authenticated integrations and a secured remote browser for cross-service actions. Any consequential action must require user approval.
