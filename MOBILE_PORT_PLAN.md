# NOVA AI Mobile Port — Phase 1 Plan

## Status

- Working branch: `mobile-port/phase-1`
- Base: `main`
- Scope of this phase: architecture and a safe implementation boundary.
- No existing desktop, Python brain, Rust client, or protocol files are modified by this plan.

## 1. Product direction

NOVA AI is a mobile-first personal agent for iOS and Android. The mobile client is a control surface for conversations, tasks, approvals, activity, and connected services. The original Freefall desktop agent remains available as a separate product surface.

The mobile app must not promise unrestricted control of other mobile apps. iOS does not expose general-purpose cross-app screen and input automation. Android automation is also permission- and policy-constrained. Mobile NOVA should therefore prioritize authenticated APIs, integrations, and a remote browser controlled by the backend. Device features (microphone, camera, share sheet, notifications) are used only with explicit user permission.

## 2. Existing repository facts

- The repository is currently a Python package named `freefall` (see `pyproject.toml`).
- The Python package lives under `src/freefall`.
- The repository already contains a versioned protocol under `protocol/` and Rust client code under `clients/`.
- The desktop application is under `app/`.
- The current Python dependencies and platform-specific capture/input dependencies are designed around desktop operating systems. They should not be copied wholesale into a mobile app.
- Keep the MIT license and upstream attribution/notices intact.

## 3. Target architecture

```
NOVA Mobile (Expo / React Native / TypeScript)
        |
        | HTTPS + streaming (SSE initially; WebSocket where needed)
        v
NOVA API (Python / FastAPI)
        |
        +-- Authentication and user/session authorization
        +-- Agent orchestration and policy/safety gate
        +-- Provider adapters (keys stored server-side)
        +-- Conversation and task persistence
        +-- Tool registry and approval workflow
        +-- Browser worker (isolated Playwright sessions)
        |
        +-- Existing Freefall core/protocol adapters where compatible
        |
        +-- Database / object storage / optional vector memory
```

The mobile app must never contain provider API secrets. All provider calls and privileged tool execution go through the authenticated backend. The backend must authorize every conversation, task, browser session, and integration against the requesting user.

## 4. Mobile application

Recommended implementation: Expo + React Native + TypeScript, with Expo Router.

Initial navigation:
- **Home** — agent chat, voice entry point, suggested actions.
- **Tasks** — queued, running, waiting for approval, completed, and failed tasks.
- **Activity** — auditable timeline of agent actions and tool results.
- **Integrations** — connected services and permission status.
- **Memory** — user-visible saved facts with edit/delete controls.
- **Settings** — model/provider preferences, privacy, account, and diagnostics.

The first vertical slice should deliver a real authenticated chat against the backend, persisted conversation history, streamed assistant responses, and clear error/loading states. Do not ship fake AI responses or mock task completion as if it were real.

## 5. Backend boundaries

Create a new mobile/API layer rather than turning the desktop CLI into a web server by accident.

Initial API contract (versioned under `/api/v1`):
- `POST /auth/session` or a supported OAuth/Supabase auth flow.
- `GET /me`
- `GET /conversations`
- `POST /conversations`
- `GET /conversations/{id}/messages`
- `POST /conversations/{id}/messages` (stream response)
- `GET /tasks`
- `POST /tasks/{id}/approve`
- `POST /tasks/{id}/cancel`
- `GET /activity`
- `GET /integrations`

These are target contracts, not claims that endpoints already exist. Final request/response schemas must be defined before implementation and validated with tests.

## 6. Safety and privacy requirements

- Require authentication for all user data and agent operations.
- Enforce per-user ownership checks on every resource.
- Keep API keys, OAuth refresh tokens, and browser session credentials server-side; encrypt secrets at rest.
- Use short-lived access tokens and secure device storage for session credentials.
- Require explicit approval before consequential external actions (sending messages, purchases, deleting data, publishing, changing account settings).
- Show the proposed action, target, and relevant data before approval.
- Maintain an append-only activity/audit record for tool execution.
- Isolate browser sessions by user; prevent access to private network/metadata endpoints (SSRF controls).
- Add rate limits, request validation, timeouts, and safe cancellation.
- Provide user controls to inspect and delete stored memory and conversation data.

## 7. Delivery phases

### Phase 1 — Foundation (this branch)
- Preserve existing desktop/core implementation.
- Define mobile/backend architecture and API contract.
- Confirm protocol reuse points before writing adapters.
- Establish environment and secret-management rules.

### Phase 2 — Real mobile chat
- Create Expo app under `mobile/`.
- Add authentication and secure session handling.
- Implement conversation list, chat UI, streaming, and persistence.
- Connect to a real configured model provider through the backend.
- Add automated tests for auth boundaries and conversation ownership.

### Phase 3 — Agent tasks and approvals
- Add task lifecycle, tool registry, approval/rejection, cancellation, and activity log.
- Reuse compatible protocol message types; add versioned extensions rather than silently changing v1.

### Phase 4 — Browser and integrations
- Add isolated remote browser sessions and a small allowlisted integration set.
- Add audit events and explicit approval for consequential actions.

### Phase 5 — Voice and release hardening
- Add push-to-talk/voice streaming with user permission.
- Add crash reporting, privacy controls, accessibility, offline/error states, and release builds.

## 8. Acceptance criteria for the first usable mobile release

- User can sign in and sign out.
- User can create, reopen, and delete their own conversations.
- User can send a message and receive a real model response from a server-configured provider.
- Responses stream or show a clear non-streaming fallback.
- Conversation history survives app restart.
- A user cannot read another user's conversations by changing an ID.
- Provider secrets are absent from the mobile bundle and client logs.
- Loading, offline, timeout, rate-limit, and provider-error states are visible and recoverable.
- Desktop functionality and existing tests remain unaffected.

## 9. Cost-conscious implementation notes

Keep the first version provider-agnostic and allow a user-supplied provider key to be stored securely on the backend if the deployment model supports it. Do not assume any AI provider, database, browser worker, or hosting tier is permanently free; verify quotas and limits before deployment. Avoid paid infrastructure until the first vertical slice has been tested.

## 10. Immediate next engineering tasks

1. Inspect the current protocol schema and Python brain entry points to identify reusable message/event types.
2. Define the API request/response models and authentication boundary.
3. Scaffold the Expo app in `mobile/` without changing existing desktop paths.
4. Implement one end-to-end vertical slice: sign-in → send chat message → backend provider call → streamed response → persisted history.
5. Add tests and document exact local/deployment setup.

