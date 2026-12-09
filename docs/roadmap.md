# Roadmap

Status is explicit: nothing is marked "done" unless it exists in code.

## Milestone 1 — foundation (complete)

- [x] Environment inspection, npm workspaces, Next.js/TypeScript/Tailwind/shadcn-style UI
- [x] Prisma/PostgreSQL schema, adapter interfaces, JECRC demo connector
- [x] Dashboard with eight labelled demo-data sections and placeholder pages
- [x] Validation, in-memory rate limiting, audit redaction, documentation, 12 tests

## Milestone 2 — integration readiness & academic automation (complete)

- [x] Attendance manual entry, CSV import, history, 75/80/85% projections, shortage detection
- [x] Assignment CRUD, six states, filters, dashboard deadlines
- [x] Notice CRUD with categories, bookmarks, read state and validated PDF attachments
- [x] Timetable editor with instructor/classroom and calendar/weekly views; exam dates
- [x] Provider-independent PDF engine: PDF-only validation, limits, safe storage, preserved original, separate optimized copy, corruption handling
- [x] Submission preparation flow with explicit student-entered ERP confirmation
- [x] Reminder engine: 7d/3d/24h/1h, Asia/Kolkata, preferences, dedupe, rescheduling, BullMQ worker, in-app notifications and delivery records
- [x] Expanded Prisma schema, initial migration, Prisma + JSON stores, user isolation, audit events
- [x] Explicit live capability flags and future integration contracts; JECRC reports all false
- [x] New pages/forms with loading, empty, error and success states; 37 tests passing

## Blocked on university authorization (not implemented)

- [ ] Written JECRC/Mastersoft integration agreement and documented API/sandbox
- [ ] Institution-approved SSO/consent flow replacing the dev identity shim
- [ ] Authorized live connector behind `ErpConnector` (read-only first)
- [ ] Authorized ERP submission, only after upload constraints and review are published
- [ ] Supabase private storage provider and KMS-backed connection metadata
- [ ] Redis-backed distributed rate limiting and durable audit persistence
- [ ] Prisma 7 migration (driver adapters + new generator) to clear CLI-only advisories

## Future milestones

- [ ] Web Push provider behind the notification abstraction
- [ ] Document compression alternatives (qpdf/Ghostscript provider) behind `DocumentProcessor`
- [ ] Academic performance trends and exam countdown
- [ ] Full privacy/retention and deletion workflows
