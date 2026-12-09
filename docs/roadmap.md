# Roadmap

Status is explicit: nothing below is marked "done" unless it exists in code.

## Milestone 1 — foundation (complete)

- [x] Environment inspection and dependency version selection
- [x] npm workspace monorepo: `apps/web`, `packages/*`, `services/*`
- [x] Next.js App Router, strict TypeScript, Tailwind CSS, shadcn-style primitives, light/dark mode
- [x] PostgreSQL/Prisma schema (users, RBAC, academic records, audit, encrypted metadata)
- [x] ERP adapter interfaces + JECRC demo connector with limitations
- [x] Dashboard with eight clearly labelled demo-data sections
- [x] Attendance, notices, assignments, timetable and settings pages
- [x] Loading, error and empty states; Zod validation; rate limiting; audit redaction
- [x] `.env.example`, documentation and unit tests for business logic

## Milestone 2 — authorization and data import (blocked on university approval)

- [ ] Written integration agreement and documented API/sandbox from JECRC/Mastersoft
- [ ] Student consent and institution-approved authentication (no ERP password capture)
- [ ] Authorized live connector behind `ErpConnector` (read-only first)
- [ ] Redis/BullMQ synchronization jobs with backoff and audit persistence
- [ ] Supabase private storage and signed, short-lived upload URLs
- [ ] Prisma 7 migration (driver adapters + new generator) to clear CLI-only dependency advisories

## Milestone 3 — student workflows (blocked on milestone 2)

- [ ] Deadline reminders (email/push) with explicit opt-in
- [ ] Document compression with preview and per-file confirmation
- [ ] Assignment submission only if explicitly authorized, with receipt and audit trail
- [ ] Academic performance trends and exam countdown

## Explicit non-goals for milestone 1

No real ERP login, no CAPTCHA/OTP handling, no scraping, no automated
submissions, no fabricated "live" status, and no presentation of demo data as
university records.
