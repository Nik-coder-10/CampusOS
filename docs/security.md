# Security

Security is part of the foundation, even though milestone 1 has no live ERP
connection.

## Implemented

- **No credential capture.** The UI never asks for ERP usernames, passwords, CAPTCHA answers or OTPs. `ErpCredentials` exists only as a transport contract and is not wired to any UI; authentication methods throw `NotImplementedError`.
- **No secret values in bundles or logs.** Server-only connector registry; `.env.example` uses placeholders; Settings page reports only whether variables are *present*.
- **Audit redaction.** `createAuditEvent` recursively replaces values under sensitive keys (`password`, `token`, `secret`, `cookie`, `otp`, `captcha`, `credential`, …) with `[REDACTED]` before logging.
- **Input validation.** Zod schemas validate all API payloads; file-name, MIME-type and size allowlists are centralized in `packages/shared-types` and unit-tested.
- **Rate limiting.** `/api/files/validate` uses a fixed-window limiter (10 requests/minute per client key). It is explicitly documented as development-only.
- **Server-side authorization boundary.** All data access goes through server components/services; no client-side direct ERP access exists.
- **RBAC-ready schema.** `User.role` (`STUDENT`/`ADMIN`) and per-user records are modeled in Prisma.
- **Encrypted connection metadata schema.** `ConnectionMetadata` stores only AES-256-GCM ciphertext, IV, auth tag and a KMS/secret-manager reference.
- **Private-by-design storage.** `SUPABASE_BUCKET` is named `assignment-submissions-private`; no bucket is created or written to in milestone 1.
- **Error handling.** Dedicated loading/error/empty states; the error boundary logs only `error.message`, never full error objects.

## Deferred (must be done before live mode)

- Real authentication, session rotation, CSRF protection and server-side authorization checks on every data access.
- Redis-backed distributed rate limiting.
- Content verification by magic bytes, malware scanning and private signed upload URLs.
- Database-backed audit log persistence and retention policy.
- KMS envelope encryption for connection metadata and secret-manager integration.
- Consent records, data export/deletion flows and a privacy review.

## Dependency audit status

At milestone 1, `npm audit` reports four high-severity advisories in
`deepmerge-ts` / `effect`, transitive dependencies of the Prisma 6 CLI only.
They affect local schema tooling, not the deployed application. Prisma 7
(their fixed line) requires driver adapters and a different generator setup, so
the migration is tracked in the roadmap rather than mixed into the foundation.
The Next.js 16 upgrade removed the earlier PostCSS advisories.

## What is deliberately absent

No CAPTCHA solver, no OTP interception, no cookie replay, no browser automation
of the ERP, no reverse-engineered private API, and no automated submission. See
[`erp-integration.md`](erp-integration.md) for the reasoning and the
authorization preconditions.
