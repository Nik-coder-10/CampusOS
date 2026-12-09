# Architecture

CampusOS is a **modular monolith** with a Next.js web app, shared packages and
independently deployable workers. ERP access stays behind one adapter interface;
no UI component talks to an ERP.

## Layout (milestone 2)

```
apps/
  web/                     App Router UI, API routes, forms, services
services/
  worker/                  Redis/BullMQ reminder scheduler + dispatcher
  erp-service/             Python FastAPI scaffold (health only)
packages/
  database/                Prisma schema, migrations, Prisma + JSON data stores
  shared-types/            Zod domain models and business rules
  document-processing/     PDF validation + provider-independent compression
  ui/                      Reusable shadcn-style components + source labels
  erp-connectors/          Adapter interfaces, capability flags, JECRC demo
docs/                      Architecture, ERP, security, roadmap
```

Dependency direction: `web → erp-connectors → shared-types`, `web → database → shared-types`,
`web → document-processing → shared-types`, `web → ui`, `worker → database`.
No package imports from `web`.

## Data flow

```
Dashboard / pages (server components)
  → lib/services or lib/data/views
  → DataStore (Prisma when DATABASE_URL, JSON fallback otherwise)
  → shared business rules (attendance, deadlines, reminders, submission)

Mutations (client forms → API routes)
  → Zod validation → getWriteUserId() → DataStore (userId-scoped)
  → audit event (redacted) → router.refresh()

Reminders
  → assignment create/update → scheduleRemindersForUser() → DataStore.syncReminders()
  → BullMQ `dispatch-due` (or server-evaluated fallback) → notification + delivery record
```

## Store abstraction

`DataStore` exposes explicit `userId`-scoped methods for every resource. Two
implementations:

- `PrismaDataStore` — production, PostgreSQL, transactions for attendance imports
  and submission confirmations.
- `LocalJsonStore` — development fallback when `DATABASE_URL` is unset; a
  gitignored JSON file under `apps/web/.local-data`. It is single-process and not
  for production.

Both produce the same domain types, so the UI is unchanged. `source` is mandatory:
`demo`, `manual`, `imported`, or `erp-live`.

## Document engine

`DocumentProcessor` is provider-independent. The built-in `PdfLibDocumentProcessor`
validates extension + MIME + `%PDF` signature, enforces size limits, stores uploads
under a path-safe relative name, preserves the original, and writes a separate
`.optimized.pdf`. It re-encodes simple RGB/JPEG images and saves with object
streams. Storage paths are resolved inside a configured root; traversal throws.

## Reminders

Offsets: 10080 / 4320 / 1440 / 60 minutes. Times are formatted in Asia/Kolkata.
`reconcileReminders` diffs desired vs persisted plans using unique dedupe keys;
changed deadlines cancel old keys and create new ones. BullMQ worker jobs are
disabled unless `WORKER_ENABLED=true` and `REDIS_URL` are set.

## ERP adapter contract

`ErpConnector` still composes auth, profile, attendance, notices, assignments,
timetable, exams and sync providers. Milestone 2 adds explicit live flags:
`supportsAuthentication`, `supportsAttendanceSync`, `supportsNoticeSync`,
`supportsAssignmentSync`, `supportsAssignmentSubmission`, `supportsTimetableSync`,
`supportsExamSync`. The JECRC connector reports **all false**. Separate contracts
(`OfficialApiIntegration`, `AuthorizedManualImport`, `ErpSynchronizationService`)
describe future authorized work without implementing it.

## Security boundary

The session selector is a development identity shim, not authentication. All data
is scoped by a validated user id, mutations call `ensureUser()`, and audit events
are redacted before storage. No credentials, cookies or OTPs are accepted.

## Trade-offs

| Decision | Why | Cost |
| --- | --- | --- |
| JSON fallback store | No local PostgreSQL daemon; app remains runnable | Single-process, no production use |
| Dev identity shim | Enables isolation testing without inventing auth | Must be replaced before real data |
| PDF-only processing | Explicit milestone requirement | Other document types rejected |
| Lossy image recompression | Simple provider with no native binaries | Some color spaces untouched |
| Server-evaluated reminder fallback | Works without Redis | Not durable across restarts |
