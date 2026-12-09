# CampusOS — JECRC Student ERP Companion (Milestone 4)

CampusOS is now a multi-user application with real authentication, PostgreSQL
persistence, private Supabase storage, Redis-backed background jobs and Web Push.
The JECRC/Mastersoft integration remains **disabled**: no ERP login, CAPTCHA
handling, scraping or automated submission exists.

See [`docs/deployment.md`](docs/deployment.md) for the full deployment, staging,
migration, load-test, security and launch-readiness record. ERP authorization
requirements remain in [`docs/erp-integration.md`](docs/erp-integration.md).

## Updated project structure

```
apps/web/                    App Router UI, auth pages/routes, API routes, /sw.js
packages/
  auth/                      Argon2id, tokens, CSRF, validation schemas
  database/                  Prisma schema, migration, Prisma store (dev JSON opt-in)
  document-processing/       PDF engine + Supabase/local private storage providers
  push/                      VAPID Web Push sender and delivery records
  shared-types/              Zod models, attendance/CSV/reminder/submission rules
  ui/                        Reusable components and source labels
  erp-connectors/            Adapter interfaces, honest JECRC demo connector
services/
  worker/                    BullMQ reminders, retries, DLQ, monitoring
  erp-service/               FastAPI scaffold (health only)
docs/                        architecture, ERP, security, roadmap
```

## Added in milestone 4

Deployment preflight and per-environment config validation, structured JSON logs
with request IDs, error-tracking abstraction, DB/Redis health checks, admin
operational health dashboard, Next.js security headers/same-origin CORS, worker
graceful shutdown/health checks/Redis version gating/DLQ verification, branded
email templates with no token logging, self-only push test notification,
account export/deletion, CI pipeline, load-test harness and deployment/rollback
documentation.

## Implemented in milestone 3

- **Auth:** registration, email verification, login, password reset, Argon2id hashing, hashed session tokens, HttpOnly/SameSite/Secure cookies, expiry/revocation/logout-all, lockout, CSRF.
- **Authorization:** `requireUserId()` on every protected API route, `requirePageUser()` on pages; user ids come from sessions, never request parameters.
- **Database:** expanded Prisma models (sessions, tokens, push subscriptions/deliveries, auth actions), regenerated migration, production guard against JSON fallback, transactions for attendance imports and submission confirmation, per-user indexes/constraints.
- **Storage:** private Supabase bucket, user-prefixed paths, 60-second signed URLs, ownership checks, secure deletion, PDF validation and failure recovery from the stored original.
- **Background:** Redis distributed rate limiter (fail-closed in production), BullMQ jobs with retries/backoff, dead-letter queue, duplicate prevention, ADMIN-only queue monitoring endpoint.
- **Notifications:** Web Push with VAPID, service worker, subscribe/unsubscribe APIs, deadline and notice pushes, delivery status tracking.
- **Documentation:** architecture, ERP authorization requirements, security audit, deployment/backup instructions below.

## Environment variables

Copy `.env.example` to `.env.local` (Next.js) and `.env` (Prisma CLI). Never commit real values.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection — **required in production** |
| `CAMPUSOS_STORAGE_BACKEND` | Set `prisma` to forbid the dev JSON fallback |
| `APP_URL` | Base URL for verification/reset links |
| `CSRF_SECRET` | Required in production for CSRF HMAC |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email delivery (console provider in dev only) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET` | Private PDF storage |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web Push |
| `CAMPUSOS_STAGING_DIR`, `CAMPUSOS_DATA_DIR` | Temporary PDF staging / dev JSON store |
| `REDIS_URL`, `WORKER_ENABLED` | Rate limiting and BullMQ worker |

Generate VAPID keys with `npm run vapid:keys`.

## Local setup (development)

```bash
npm install
npm run db:generate
copy .env.example .env.local
copy .env.example .env
npm run dev                       # http://localhost:3000
```

Without `DATABASE_URL`, development uses a gitignored JSON store and console
email links. Register at `/register`; the verification URL is printed in the
dev server console.

## Production / deployment

1. Provision PostgreSQL 14+, Redis 6.2+, a private Supabase bucket and Resend/VAPID credentials.
2. Set all variables above. `NODE_ENV=production` forbids JSON storage, console email and missing CSRF/VAPID secrets.
3. Apply migrations: `npm run migrate:deploy`.
4. Deploy `apps/web` to Vercel (Node runtime). Deploy `services/worker` separately with the same `DATABASE_URL` and `REDIS_URL`, and `WORKER_ENABLED=true`.
5. Create the private Supabase bucket named by `SUPABASE_BUCKET`; do not expose the service-role key to the browser.
6. Configure the service worker at `/sw.js` and allow push permissions in the browser.

### Database migration details

Migration: `packages/database/prisma/migrations/20261209000000_init/migration.sql`
(519 lines, UTF-8). It creates users with `passwordHash`/verification fields,
sessions, email/reset tokens, push subscriptions/deliveries, all academic tables,
enums, uniqueness constraints and per-user indexes. It was applied successfully
to a real PostgreSQL 16 instance during verification. For future schema changes
use `npm run db:migrate` in development and commit the generated SQL.

### Backup and restoration

```bash
# Backup
pg_dump "$DATABASE_URL" -Fc -f campusos.backup

# Restore into an empty database
pg_restore --clean --if-exists -d "$RESTORE_DATABASE_URL" campusos.backup
```

Take backups before migrations, store them encrypted, and test restores
periodically. Supabase objects need a separate bucket backup (e.g. versioned
objects or periodic sync); database backups do not include PDF files.

## New API endpoints

`/api/auth/{register,verify-email,login,logout,logout-all,me,password-reset/request,password-reset/confirm}`,
`/api/session` (read-only legacy check), `/api/push/{public-key,subscribe,unsubscribe,deliveries}`,
`/api/documents/{process,url}`, `/api/admin/queue`, plus the milestone-2 academic
routes, all protected by session authorization and (for mutations) CSRF.

## Tests and results

```bash
npm run typecheck   # 9 workspaces — passed
npm test            # 52 tests — all passed
npm run build       # Next.js 16 production build — passed
```

Integration checks performed locally:

- PostgreSQL 16 migration applied to real databases (`campusos`, `campusos_test`); verified 2 users, 2 sessions, 1 assignment, 7 audit rows via Prisma.
- End-to-end auth: register → verify → login → CSRF-protected assignment creation → logout → 401; session tokens differed across logins; cross-user assignment counts 1 vs 0.
- Redis 5 rate limiting: 3 accepted reset requests, 4th returned 429; Redis keys created.
- BullMQ worker started with `REDIS_URL` (Redis 5.0.14), created reminder queues and a repeating scheduler; ADMIN monitoring endpoint returned queue counts, student got 403.
- Invalid `.exe` upload rejected with 400; no PDF stored.
- Prisma client generated from final schema.

Node's built-in test runner requires Node ≥ 22.6.

## Remaining limitations

- No official JECRC/Mastersoft API; all live capability flags remain false.
- Web Push delivery to a real browser and Resend email delivery were not exercised (no credentials/browser subscription).
- Supabase signed URLs and deletion were tested with the local development provider only; real bucket credentials were unavailable.
- Redis 3.0.504 from winget is too old for BullMQ; verification used a downloaded Redis 5.0.14 build. Production should use Redis ≥ 6.2.
- `npm audit` reports four high-severity advisories in Prisma 6 CLI-only dependencies, not in the running app.
- External penetration testing and privacy review are outstanding. **Production readiness is not claimed** until those and the credential-dependent checks are completed.
