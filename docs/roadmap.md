# Roadmap

Status is explicit: nothing is marked "done" unless it exists in code.

## Milestone 1 — foundation (complete)

- [x] Workspace, Next.js, TypeScript, Tailwind, demo dashboard and ERP interfaces

## Milestone 2 — academic automation (complete)

- [x] Attendance/CSV, assignments, notices, timetable, PDF engine, preparation flow, reminders, worker, 37 tests

## Milestone 3 — production hardening

- [x] Argon2id registration/login, email verification, password reset, session hashing/expiry/revocation, CSRF
- [x] Server-side authorization on protected pages/routes; dev identity shim removed
- [x] Expanded Prisma schema, regenerated initial migration, production guards against JSON fallback
- [x] Supabase private storage provider, signed URLs, ownership checks, secure deletion, failure recovery
- [x] Redis-backed distributed rate limiting; BullMQ retries, dead-letter queue, monitoring
- [x] Web Push with VAPID, service worker, subscription management, delivery records
- [x] Security tests: access control, IDOR, CSRF, tokens, upload/ownership, rate limiting, redaction

## Milestone 4 — deployment & launch readiness (complete)

- [x] Deployment architecture, environment audit, preflight and startup validation
- [x] Structured logs, request IDs, error-tracking abstraction, health endpoints, admin ops dashboard
- [x] Worker graceful shutdown, health checks, Redis version gate, retries/DLQ/restart verification
- [x] Supabase storage audit, branded email templates, no token logging, self-only push test notification
- [x] Account export/deletion, security headers/CORS, CI pipeline, load-test harness (10/50/100 users)
- [x] Migration audit, clean/upgraded DB verification, backup restore test, staging/rollback docs

## Blocked on university authorization

- [ ] Official JECRC/Mastersoft API and sandbox
- [ ] Institution-approved SSO/consent flow
- [ ] Authorized live connector and any submission endpoint

## Remaining production checklist

- [ ] Apply and verify migrations against the target PostgreSQL instance
- [ ] Provision Redis and verify queue/dead-letter behaviour in staging
- [ ] Provision Supabase private bucket and test signed URLs/deletion with real credentials
- [ ] Configure Resend and VAPID credentials, then verify email/push delivery
- [ ] Configure distributed rate limiting with production Redis
- [ ] External penetration test and privacy review
