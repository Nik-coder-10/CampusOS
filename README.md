# CampusOS — JECRC Student ERP Companion (Milestone 2)

Milestone 2 makes academic management functional **independently of live ERP access**.
Students can import and analyse attendance, manage assignments/notices/timetables,
validate and optimize PDFs, prepare submissions, and receive server-side deadline
reminders. The JECRC/Mastersoft connector remains demo-only and honest: there is
**no ERP login, CAPTCHA handling, scraping or automated submission**.

See [`docs/erp-integration.md`](docs/erp-integration.md) for the public-interface
investigation and authorization requirements.

## Updated project structure

```
CampusOS/
├─ apps/web/                       Next.js App Router UI + API routes
│  ├─ app/api/                     attendance, assignments, notices, timetable,
│  │                               examinations, documents, submissions,
│  │                               reminders, notifications, session
│  ├─ app/{documents,submissions,notifications}/   new pages
│  ├─ components/forms/            client forms with loading/error/success states
│  └─ lib/{auth,data,security,services}/
├─ services/
│  ├─ worker/                      Redis/BullMQ reminder scheduler + dispatcher
│  └─ erp-service/                 FastAPI scaffold (health only)
├─ packages/
│  ├─ database/                    Prisma schema, migrations, Prisma + JSON stores
│  ├─ shared-types/                Zod models, projection/CSV/reminder/submission rules
│  ├─ document-processing/         PDF-only validation + replaceable processor
│  ├─ ui/                          shadcn-style primitives + source labels
│  └─ erp-connectors/              Adapter interfaces, capability flags, JECRC demo
├─ docs/                           architecture, ERP, security, roadmap
└─ .env.example
```

## Implemented modules

| Module | What works now |
| --- | --- |
| Attendance | Manual entry, CSV import with row-level validation, history, 75/80/85% consecutive-class projections, shortage flags |
| Assignments | CRUD, six states, filtering/sorting, deadline reminders, dashboard deadlines |
| Notices | CRUD, categories, bookmark/read state, PDF attachment validation |
| Timetable | Event CRUD with classroom/instructor, exam dates, calendar and weekly views |
| Documents | PDF extension/MIME/magic-byte validation, size limits, path-traversal-safe storage, original preserved, separate optimized copy with reduction stats |
| Submissions | `preparing → validated → compressed → ready → confirmed`; receipt and timestamp entered by the student only |
| Reminders | 7d/3d/24h/1h offsets, Asia/Kolkata, per-user preferences, dedupe keys, deadline-change rescheduling, in-app notifications and delivery records |
| Audit & isolation | Redacted audit events, explicit `userId` scoping in every store method |

## Local setup

```bash
npm install
npm run db:generate
copy .env.example .env.local        # Next.js
copy .env.example .env              # Prisma CLI
npm run dev                         # http://localhost:3000
```

No database is required for local evaluation: without `DATABASE_URL`, CampusOS uses
a gitignored JSON store under `apps/web/.local-data`. Uploaded PDFs are stored under
`apps/web/.local-storage` (or `CAMPUSOS_STORAGE_DIR`). Both are private paths, never
served as public URLs. Demo data remains clearly labelled and separate.

### PostgreSQL (optional but recommended)

```bash
docker run --name campusos-db -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=campusos -p 5432:5432 -d postgres:16
```

Set `DATABASE_URL` in both `.env` and `.env.local`, then:

```bash
npx prisma migrate deploy --schema packages/database/prisma/schema.prisma
# or: npm run db:push
```

The initial migration is at
`packages/database/prisma/migrations/20261209000000_init/migration.sql`. It creates
all tables, enums, constraints and indexes (including the attendance uniqueness
constraint and per-user indexes on assignments, notices, reminders and documents).

### Redis/BullMQ worker (optional)

```bash
# With REDIS_URL set:
npm run dev -w @campusos/worker
```

Set `WORKER_ENABLED=true` and `REDIS_URL=redis://...`. Without Redis, due reminders
are evaluated server-side when reminder APIs are called. This is a documented
development fallback, never a browser timer.

## Environment variables

See `.env.example`. Key additions in milestone 2: `CAMPUSOS_DATA_DIR`,
`CAMPUSOS_STORAGE_DIR`, `REDIS_URL`, `WORKER_ENABLED`. No secret values are ever
displayed in the UI; Settings only reports whether a variable is present.

## New API endpoints

| Endpoint | Operations |
| --- | --- |
| `/api/session` | GET/POST development identity shim (not authentication) |
| `/api/attendance` | GET list/projections, POST manual record, DELETE by id |
| `/api/attendance/import` | POST multipart CSV import |
| `/api/assignments` | GET/POST/PATCH/DELETE |
| `/api/notices` | GET/POST/PATCH/DELETE (PDF attachment supported) |
| `/api/timetable` | GET/POST/PATCH/DELETE |
| `/api/examinations` | GET/POST |
| `/api/documents` | GET list, POST multipart PDF upload + optional compression |
| `/api/submissions` | GET/POST/PATCH (validate, compress, ready, confirm) |
| `/api/reminders` | GET/POST (sync/dispatch)/PATCH preferences |
| `/api/notifications` | GET/PATCH mark read |

All mutations are validated with Zod, scoped to the request user, and audited.

## Tests and verification

```bash
npm run typecheck   # all 7 workspaces
npm test            # 37 tests, all passing
npm run build       # Next.js 16 production build
```

Coverage includes attendance math and projections, CSV validation, deadlines,
reminder scheduling/dedupe/rescheduling, submission transitions, PDF validation,
image optimization, corrupted-document handling, student isolation, and ERP
capability reporting. API workflows were smoke-tested end-to-end, including CSV
import, PDF upload/compression, the full preparation flow, reminder dispatch and
cross-user isolation.

## Migration details

Prisma 6 schema changes: new `AttendanceImport`, `DocumentAsset`,
`SubmissionPreparation`, `ReminderPreference`, `Reminder`, `ReminderDelivery` and
`InAppNotification` models; expanded `Assignment` (statuses, size/MIME limits),
`Notice` (read/bookmark/attachment), `TimetableEvent` (instructor), extended
`AuditAction`, and new indexes/uniqueness. Demo data is never written by the ERP
connector. The JSON fallback mirrors the same shapes for local development.

## Remaining limitations

- No authorized JECRC/Mastersoft API. All live capability flags remain `false`; no login or submission automation exists.
- The session selector is a **development identity shim**, not real authentication. Replace with institution-approved SSO before storing real student data.
- The in-memory rate limiter is dev-only; use Redis-backed limiting in production.
- Web Push is interface-only; no push notifications are sent.
- PDF optimization targets simple RGB/JPEG images and object streams; other color spaces are preserved unchanged.
- No local PostgreSQL/Redis daemon was available during development; Prisma schema, generated client and migration SQL were validated, but a live database was not exercised here.

## Honesty note

Demo records are fictional and labelled `Demo data`. Manual and imported records
are labelled `Manual` / `Imported`. A preparation is never reported as submitted
to JECRC unless the student enters an ERP confirmation and timestamp; even then it
is described as student-reported, not ERP-verified.
