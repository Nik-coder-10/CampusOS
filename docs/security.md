# Security

Milestone 3 replaces the development identity shim and removes silent production
fallbacks. This document records the controls, the tests and the findings.

## Implemented controls

- **Authentication:** Argon2id password hashing (pure JS, 19 MiB memory, t=2, p=1); registration, email verification (24h token), password reset (1h token), 12-character minimum password, lockout after 5 failed logins for 15 minutes.
- **Sessions:** random opaque token in an `HttpOnly`, `SameSite=Lax`, `Secure`-in-production cookie; only SHA-256 hashes stored; 12-hour expiry; explicit revocation and logout-all; new token on every login (session fixation resistant).
- **Authorization:** `requireUserId()` on every protected API route; `requirePageUser()` redirects unauthenticated/unverified users. User ids are derived from the session, never from request parameters.
- **CSRF:** double-submit token bound to the session id; required on every mutation route; HMAC-verified server-side.
- **Rate limiting:** Redis-backed fixed-window limiter when `REDIS_URL` is set; fail-closed in production if Redis is unavailable; in-memory fallback only in development.
- **Storage:** private Supabase bucket with user-prefixed object paths, ownership verification before read/delete, 60-second signed URLs, upload limits, PDF signature checks, path-traversal rejection and processing-failure recovery from the stored original.
- **Web Push:** VAPID-based, subscription revocation, expired-subscription cleanup on 404/410, delivery status records per subscription.
- **Audit:** redacted audit events for registration, login failures, verification, resets, uploads, processing, submissions and reminder scheduling.
- **ERP:** no live login, CAPTCHA handling, scraping or automated submission. Capability flags remain false.

## Security tests performed

| Area | Test |
| --- | --- |
| Password hashing | Hash/verify, unique salts, tampered and malformed PHC strings |
| Tokens/CSRF | Deterministic token hashing, HMAC binding to session id, mismatch rejection |
| Registration/reset | Validation rejects weak passwords and short tokens; single-use tokens |
| Session lifecycle | Issue, lookup by hash, revoke, revoke-all, lockout counters |
| Access control/IDOR | Cross-user reads, updates and deletes return null/false (`store.test.ts`, `auth-store.test.ts`) |
| Storage ownership | Cross-user object paths rejected; corrupted PDFs handled; path traversal rejected |
| Rate limiting | Limit enforced, window reset verified |
| Sensitive leakage | Redaction tests confirm passwords/tokens never appear in audit metadata |
| Worker | Dedupe keys, deadline-change rescheduling, queue monitoring helpers |
| ERP | All live capability flags false; live mode blocked |

## Findings and remediations

| Finding | Status |
| --- | --- |
| Dev identity shim allowed arbitrary user selection | Removed; real sessions now required |
| JSON store silently used without DATABASE_URL | Production now throws; dev fallback must be explicit if desired |
| In-memory rate limit shared across processes | Redis limiter added; fail-closed in production |
| Local file storage had no signed URLs or ownership checks | Supabase provider with ownership checks and 60s signed URLs added |
| CSRF absent on mutations | Tokens required and verified on all mutation routes |
| Web Push was interface-only | VAPID sender, service worker, subscription management and delivery records added |

## Open items (production readiness not yet claimed)

- PostgreSQL 16 migrations and multi-user isolation were exercised locally against a real database; Redis 5 rate limiting and BullMQ queue/scheduler creation were verified. Supabase signed URLs and deletion were exercised only with the local development provider (no real bucket credentials).
- Resend/VAPID delivery has not been sent to a real inbox or browser.
- `npm audit` still reports four high-severity advisories in Prisma 6 CLI-only dependencies (`deepmerge-ts`, `effect`); they are not in the running app.
- A full external penetration test and privacy review are still required.
- Web Push subscriptions are tied to one browser; multi-device management is not implemented.

No claim of production readiness is made until the open items are closed with real infrastructure.

## Milestone 4 internal review

The final internal review is recorded in
[`docs/deployment.md`](deployment.md#9-security--privacy-review-internal). It
confirmed startup validation, structured redacted logging, security headers,
worker hardening, account export/deletion and admin-only health visibility.
It is an **internal review, not an external penetration test**; external testing
and real Supabase/Resend/VAPID verification remain outstanding.
