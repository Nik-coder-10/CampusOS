# Architecture

CampusOS is a **modular monolith** with a single Next.js web application and
clearly separated packages. ERP access is isolated behind one interface so a
future university integration never changes the UI.

## Layout

```
apps/
  web/                     Next.js App Router UI + Next.js API routes
services/
  worker/                  Redis/BullMQ jobs (scaffold, no jobs yet)
  erp-service/             Python FastAPI integration service (scaffold)
packages/
  database/                Prisma schema and lazy client
  shared-types/            Domain models (Zod), business rules, security helpers
  ui/                      shadcn-style reusable primitives
  erp-connectors/          Adapter interfaces, registry, JECRC demo connector
    jecrc-mastersoft/      University-specific configuration/docs placeholder
docs/                      Architecture, ERP investigation, security, roadmap
```

Dependency direction is one-way: `web → erp-connectors → shared-types`, and
`web → ui`, `web → database`. No package imports from `web`.

## Request flow (milestone 1)

```
Browser
  → Next.js server component (app/page.tsx)
  → lib/services/dashboard.ts
  → getErpConnector()  [server-only; reads ERP_CONNECTOR_MODE]
  → JecrcMastersoftDemoConnector  [fictional records, source: "demo"]
  → shared domain functions (attendance / deadline calculations)
  → presentational dashboard components
```

API routes handle only health checks and metadata-only file validation. Neither
performs ERP requests.

## Adapter contract

`ErpConnector` composes smaller interfaces:

- `ErpAuthenticator` — authenticate, refreshSession, endSession
- `StudentProfileProvider` — getStudentProfile
- `AttendanceProvider` — getAttendance, getAttendanceSummary
- `NoticeProvider` — getNotices
- `AssignmentProvider` — getAssignments, submitAssignment
- `TimetableProvider` — getTimetable
- `ExaminationProvider` — getExaminations
- `SyncProvider` — getSyncStatus

Each record carries `source: "demo" | "erp-live"`. `getCapabilities()` and
`getLimitations()` let the UI describe exactly what is available. Unsupported
operations throw `NotImplementedError` rather than returning plausible-looking
data.

## Data and computations

PostgreSQL/Prisma models cover users, roles, profiles, attendance, notices,
assignments, timetable, exams, sync runs, redacted audit logs and AES-GCM
encrypted connection metadata. The demo dashboard does not require a database;
`getPrismaClient()` fails with a clear message if `DATABASE_URL` is absent.

Business rules (75% attendance threshold, late counts as attended, deadline
urgency, file allowlists, audit redaction) live in `packages/shared-types` and
are covered by unit tests. UI components do not reimplement them.

## Deployment

- `apps/web` → Vercel (Node.js runtime; server components and API routes).
- `services/worker` → independent Node host with Redis (future).
- `services/erp-service` → independent Python/FastAPI host (future).
- PostgreSQL and private Supabase Storage are external managed services.

The in-memory rate limiter is suitable only for local development; Vercel's
distributed runtime requires Redis-backed limiting before production.

## Design decisions and trade-offs

| Decision | Why | Alternative / cost |
| --- | --- | --- |
| Demo adapter instead of scraper | No authorized API; CAPTCHA/OTP must not be bypassed | Real data unavailable until an official integration exists |
| Server-only connector registry | Keeps mode selection and any future secrets out of client bundles | Cannot switch connector from browser settings; intentional |
| Source tag on every record | Prevents mock data being mistaken for ERP data | Slightly larger payload |
| Source-level workspace packages | No build step needed for shared code in milestone 1 | Requires `transpilePackages` in Next config |
| In-memory rate limit | Zero infrastructure for local demo | Not shared across instances; Redis planned |
