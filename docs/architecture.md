# Architecture

CampusOS is a modular monolith with a Next.js web app, shared packages and
independent workers. ERP access stays behind one adapter; no UI component talks
to an ERP.

## Layout (milestone 3)

```
apps/web/                 App Router UI, API routes, auth flows, service worker
packages/
  auth/                   Argon2id, tokens, CSRF and input schemas
  database/               Prisma schema, migrations, Prisma store (dev JSON removed in prod)
  document-processing/    PDF engine + private storage providers (Supabase/local dev)
  push/                   VAPID Web Push sender with delivery records
  shared-types/           Zod domain models and business rules
  ui/                     Reusable components
  erp-connectors/         Adapter interfaces, capability flags, JECRC demo only
services/
  worker/                 BullMQ reminders, retries, dead-letter queue, monitoring
  erp-service/            FastAPI scaffold (health only)
```

## Authentication and authorization

- Registration → Argon2id hash (`@noble/hashes`, pure JS) → email verification token → login.
- Login creates a random opaque session token. Only its SHA-256 hash is stored in `Session`.
- Cookie: `HttpOnly`, `SameSite=Lax`, `Secure` in production, 12-hour expiry.
- Mutations require a double-submit CSRF token bound to the session id.
- `requireUserId()` is called on every protected API route; `requirePageUser()` redirects unauthenticated/unverified visitors.
- User ids are never accepted as an authorization mechanism from request parameters.
- Session revocation, logout-all, login lockout after 5 failures, one-hour reset tokens.

## Production guards

- `getDataStore()` throws when `DATABASE_URL` is missing and `NODE_ENV=production`. The JSON store is development-only.
- `getObjectStorage()` requires `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in production.
- `getEmailProvider()` requires `RESEND_API_KEY` in production.
- `CSRF_SECRET` and VAPID keys are required where those features are enabled in production.

## Storage flow

PDF bytes are validated (extension/MIME/`%PDF`), staged in a temporary directory,
optimized into a separate file, and uploaded to a private bucket under a
`userId/` prefix. Signed URLs expire in 60 seconds. Deletion removes both
original and optimized objects after ownership is verified. Failed optimization
leaves the original intact and can be retried from stored bytes.

## Background work

BullMQ jobs: `dispatch-due` (recurring, 30s), `sync-reminders`. Jobs use
exponential backoff, three attempts and stable IDs; failed jobs after all
attempts move to `campusos-reminders-dlq`. Queue counts are available through
an ADMIN-only endpoint. Redis also backs the distributed rate limiter (fail-closed
in production).

## ERP adapter

`ErpConnector` still composes all university data providers. Milestone 3 adds no
live capabilities. The JECRC adapter reports all `supports*` flags false, and
`JECRC_INTEGRATION_READINESS` documents the authorization preconditions.

## Trade-offs

| Decision | Why | Cost |
| --- | --- | --- |
| Pure-JS Argon2id | Avoids native binaries blocked on some hosts | Slower than native argon2 |
| Temporary local staging for PDFs | Keeps processor provider-independent | Requires ephemeral disk on web/worker |
| Service-role Supabase key server-side | Signed URLs without client secrets | Key must never reach client bundles |
| Fail-closed Redis limiter | Safety if Redis is down in production | Requests rejected until Redis recovers |
