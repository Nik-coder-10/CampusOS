# CampusOS deployment & launch readiness (milestone 4)

This document is the deployment-readiness record. It describes the intended
topology, the configuration, the tests actually performed, and the gaps that
remain. **Production readiness is not claimed** while external-service checks
and an external penetration test are outstanding.

## 1. Production architecture

```
Students ──HTTPS──> Next.js (Vercel or equivalent)
                      │  auth / CSRF / API / server components
                      ├──── PostgreSQL (managed, pooled) ──── users + academic data
                      ├──── Redis 6.2+ (managed) ─────────── rate limits + BullMQ queues
                      ├──── Supabase private bucket ───────── original + optimized PDFs
                      ├──── Resend API ─────────────────────── verification / reset mail
                      └──── Web Push (VAPID) ───────────────── browser notifications

Independent Node worker (separate host/process)
  └──── same PostgreSQL + same Redis ── BullMQ jobs, DLQ, health endpoint :8081/health
```

- **Web** owns authentication, authorization, validation, signed URLs and all UI.
- **Worker** owns scheduled reminder dispatch and reminder-plan sync. It never serves HTTP traffic to students, except an operator health endpoint.
- **Communication** is exclusively through PostgreSQL rows and Redis/BullMQ queues. There are no direct function calls across deployments and no shared filesystem.
- The worker is independent: stopping it leaves login, dashboard, CRUD and manual submission preparation fully usable; reminders pause until it returns.

## 2. Deployment configuration

1. Provision managed PostgreSQL 14+, Redis 6.2+, a private Supabase bucket, Resend, and VAPID keys.
2. Set the variables in `.env.example` in the platform secret store (never in the repository).
3. Run `npm run preflight`; it exits non-zero if required staging/production variables are missing or invalid and prints only presence/validity, never values.
4. Apply schema with `npm run migrate:deploy`.
5. Deploy `apps/web`. `instrumentation.ts` re-checks configuration when the Node server starts.
6. Deploy `services/worker` separately with `WORKER_ENABLED=true`, `REDIS_URL`, `DATABASE_URL` and `WORKER_HEALTH_PORT`.
7. Configure HTTPS and a custom domain at the platform/reverse proxy; `APP_URL` must be the `https://` origin. The proxy sets HSTS, `nosniff`, `X-Frame-Options: DENY`, referrer/permissions policies and same-origin-only CORS.
8. Rollback: redeploy the previous immutable build, keep `DATABASE_URL` pointing at the same database, and restore the last verified backup only if a migration caused data corruption. Never roll back by deleting an applied migration file.

No production domain or credential is invented here; supply your own.

## 3. Environment variables

| Variable | Obtained from | Web | Worker | Production requirement |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | Managed PostgreSQL provider | yes | yes | required |
| `REDIS_URL` | Managed Redis 6.2+ | yes | yes | required |
| `APP_ENV` / `NODE_ENV` | Deployment config | yes | yes | `production` or `staging` |
| `APP_URL` | Your HTTPS origin | yes | yes | required, HTTPS |
| `CSRF_SECRET` | Secret manager (32+ bytes) | yes | no | required |
| `RESEND_API_KEY`, `EMAIL_FROM` | Resend dashboard / verified sender | yes | no | required |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET` | Supabase project settings | yes | no | required |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | `npm run vapid:keys` | yes | yes | required for push |
| `WORKER_ENABLED`, `WORKER_CONCURRENCY`, `WORKER_HEALTH_PORT` | Worker deployment | no | yes | `true`, tuned, health port |
| `ERROR_TRACKER_WEBHOOK` | Your error-tracking service | yes | yes | optional |
| `ERP_CONNECTOR_MODE` | CampusOS config | yes | no | must remain `demo` |

Server secrets are never exposed through `NEXT_PUBLIC_*`; VAPID public key is the only intentional browser value.

## 4. Database migration audit

- One migration exists: `20261209000000_init/migration.sql` (519 lines, UTF-8). It was created before any local database applied it, so no applied migration was rewritten.
- Verified on a **clean** `campusos_staging` database: `prisma migrate deploy` applied it and `prisma migrate status` reported “up to date”.
- Verified upgrade path from the milestone-3 `campusos_test` database: `prisma migrate status` reports no pending migrations. Milestone 4 introduced no schema change, so no additive migration was needed.
- Verified 60 indexes and expected constraints, including `AttendanceRecord_userId_subjectCode_date_key`, `Reminder_dedupeKey_key`, `Session_tokenHash_key` and per-user indexes on assignments, documents, sessions and reminders.
- Connection pooling: use the provider's pooled connection string for the web process (e.g. Supabase pooler / PgBouncer transaction mode); the worker may use a separate pooled URL. Do not use `DIRECT_URL` for regular app traffic. Keep pool size well below the database maximum (observed peak 35 connections during the local 100-user load test).
- Backups: `pg_dump -Fc` and `pg_restore --clean --if-exists`. A local backup (55,809 bytes) was restored into a separate `campusos_restore` database with exit code 0. Supabase objects need a separate bucket backup; DB backups do not contain PDFs.

## 5. Redis and worker

- Redis 6.2+ is required; the worker checks `redis_version` and fails in staging/production below 6.2 (local verification used a 5.0.14 build with a warning only).
- BullMQ jobs use 3 attempts with exponential backoff (5s base), stable job IDs (`sync-<userId>`) and a recurring scheduler `reminder-dispatch`. Failed jobs after all attempts go to `campusos-reminders-dlq` with a stable `dlq-<jobId>`.
- Graceful shutdown on SIGTERM/SIGINT closes the worker, queues and Redis connection and exposes `shuttingDown: true` on `/health` before exit.
- Health endpoint: `GET :8081/health` returns readiness, job counters, last job time and Redis version. Queue counts are available through the ADMIN-only `/api/admin/queue` and `/api/admin/health` routes.
- Verification performed: worker started, health `ready: true`; an invalid job failed three times with backoff and appeared in the DLQ; a delayed job remained in the delayed set after worker stop and restart (reminders survive restarts).

## 6. Supabase storage

- Private bucket only (`SUPABASE_BUCKET`); paths are `userId/...`, and `ownedPath()` rejects any path not prefixed by the authenticated user.
- Original and `.optimized.pdf` objects are stored separately; originals are never overwritten. Signed URLs expire in 60 seconds.
- Uploads are PDF-only: extension, `application/pdf` MIME and `%PDF-` signature must all agree; configured size limit is 10 MB; file names are sanitized and traversal is rejected.
- Failed optimization keeps the original and records `state: failed`; `POST /api/documents/process` retries from the stored original. Deletion removes both objects after ownership verification.
- Real Supabase credentials were unavailable: signed URLs, deletion and quota handling were exercised against the explicit local development provider only. **Unverified against a live bucket.**

## 7. Email and push verification

- Resend provider uses branded HTML templates and throws on delivery failure. The mock provider used in tests stores messages without logging tokens, reset URLs or email addresses.
- Verification tokens expire in 24h, reset tokens in 1h; both are hashed in the database, single-use, and reset revokes all sessions. Login/reset routes are rate-limited through Redis.
- Web Push: VAPID configuration, service worker with notification tag collapsing, subscription persistence/revocation, 404/410 cleanup, per-user delivery records, an authenticated self-only test notification endpoint and a service-worker update check.
- **Unverified with real credentials/browser:** no Resend email was sent and no real browser subscription received a push. Mock-provider and unit tests passed.

## 8. Load test results

Harness: `scripts/seed-load-users.mjs` (100 synthetic verified users), `scripts/load-test.mjs`, `scripts/db-connections.mjs`. Local Next.js 16 **production build** (`next start`), PostgreSQL 16, Redis 5, same machine. No JECRC ERP traffic.

| Concurrency | Wall clock | login p50 / p95 | dashboard p50 / p95 | API p50 / p95 | 5xx |
| --- | --- | --- | --- | --- | --- |
| 10 | 1.8s | 1,360 / 1,387 ms | 144 / 146 ms | 144 / 243 ms | 0 |
| 50 | 7.5s | 6,395 / 6,426 ms | 402 / 460 ms | 429 / 567 ms | 0 |
| 100 | 15.4s | 13,064 / 13,277 ms | 957 / 1,459 ms | 1,026 / 1,128 ms | 0 |

Peak database connections observed: 35 (average 35 across 40 samples). A dev-mode run was much slower (dashboard p95 ~34s at 100 users) because of Turbopack compilation; production build was used for the reported numbers.

**Bottleneck identified:** concurrent Argon2id verification (19 MiB memory, t=2) on one limited CPU — login p50 grows roughly linearly with concurrency. Dashboard/API stay under ~1.5s. Remediation options: horizontal web scaling, stricter login rate limiting, native argon2 where supported, and keeping login attempts off the dashboard critical path. These are recommendations, not hidden failures. Repeated logins can hit the 15-minute Redis login limit (429); the load test flushes test keys between runs.

PDF processing time and queue throughput were not load-tested at scale; only single-document processing and job counters were verified.

## 9. Security & privacy review (internal)

Verified: Argon2id/session hashing, CSRF on all mutations, server-side authorization with `userId` from session, cross-tenant isolation, PDF-only uploads with magic-byte checks and traversal rejection, Redis rate limits, secure cookies, one-time expiring email/reset tokens, redacted audit logs, account data export and password-confirmed account deletion with storage cleanup. Logs emit structured JSON and never contain passwords, session tokens, reset tokens, CAPTCHA values or document contents.

Findings/remediations in this milestone: configuration now fails fast; dev email no longer logs URLs; request IDs and security headers added; worker shutdown/health/DLQ implemented; admin-only health dashboard added; account deletion implemented.

**Remaining risks:** no external penetration test; real Supabase/Resend/VAPID behaviour unverified; Redis 6.2 and pooled PostgreSQL not exercised in staging; Prisma 6 CLI-only `npm audit` advisories remain; multi-device push management not implemented. This is an internal review, **not** an external penetration test.

## 10. Staging

Use a separate database, Redis DB/instance, Supabase bucket, Resend sender/domain, VAPID key pair and secrets. Set `APP_ENV=staging`. Seed only synthetic accounts with `scripts/seed-load-users.mjs`; never copy real student records without explicit authorization. Deploy the same immutable build as production, run `npm run preflight` and `npm run migrate:deploy` against staging, then execute the smoke flow: register → verify → login → CSRF write → logout.

## 11. CI

`.github/workflows/ci.yml` runs `npm ci`, Prisma generate, typecheck, unit tests, migration deploy against a clean PostgreSQL 16 service, `prisma migrate status`, production build and the development-profile preflight on every push/PR to `main`.

## 12. Production launch checklist

- [ ] Preflight passes with real staging and production secrets
- [ ] Managed PostgreSQL, Redis 6.2+ and private Supabase bucket provisioned
- [ ] Migration applied and backup verified by test restore
- [ ] HTTPS/custom domain and HSTS verified
- [ ] Resend sender/domain verified and email flow tested in staging
- [ ] VAPID keys generated, service worker and test notification verified in staging browsers
- [ ] Worker health, DLQ alerting and queue-depth monitoring configured
- [ ] Error tracker webhook configured and redaction verified
- [ ] Load targets agreed; login CPU bottleneck mitigated or capacity provisioned
- [ ] Privacy/retention policy and account deletion tested
- [ ] External penetration test scheduled
- [ ] JECRC integration remains disabled (`supports*` flags false)

## 13. Remaining limitations

External integrations are unverified with real credentials; external pentest outstanding; PDF/queue load at scale unmeasured; PgBouncer pool sizing must be validated in staging; Next.js proxy convention replaced deprecated middleware but should be watched on upgrades; production readiness is **not claimed** until the checklist is fully closed.
