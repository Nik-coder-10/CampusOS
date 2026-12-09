# CampusOS — JECRC Student ERP Companion (Milestone 1)

A modern, responsive student workspace built with Next.js. **This build is a
demo**: every record is fictional, tagged `source: "demo"`, and clearly labelled
in the UI. It does **not** log in to, read from, or submit anything to the JECRC
Mastersoft ERP.

See [`docs/erp-integration.md`](docs/erp-integration.md) for the public-interface
investigation and why no live connector is implemented yet.

## Folder structure

```
CampusOS/
├─ apps/web/                       Next.js App Router application
│  ├─ app/                         Pages, layouts, loading/error, API routes
│  ├─ components/                  App shell, theme, dashboard sections
│  └─ lib/                         Services, formatting, security helpers
├─ services/
│  ├─ worker/                      Redis/BullMQ scaffold (no jobs yet)
│  └─ erp-service/                 FastAPI scaffold (health only)
├─ packages/
│  ├─ database/                    Prisma schema + lazy client
│  ├─ shared-types/                Zod domain models, business logic, tests
│  ├─ ui/                          Reusable shadcn-style components
│  └─ erp-connectors/              Adapter interfaces, registry, demo connector
│     └─ jecrc-mastersoft/         University-specific placeholder docs
├─ docs/                           Architecture, ERP, security, roadmap
├─ .env.example                    Placeholder environment variables
└─ package.json                    npm workspaces + scripts
```

## Prerequisites

- Node.js ≥ 22.6 (used by the built-in TypeScript test runner; Node 22.23 verified), npm 10+
- Python 3.11+ (only for the optional FastAPI scaffold)
- Docker (optional, for local PostgreSQL)
- PostgreSQL (only needed for Prisma commands / future data features)

## Installation and running locally

```bash
# 1. Install workspace dependencies
npm install

# 2. Generate the Prisma client (no database needed for generation)
npm run db:generate

# 3. Create your local environment file
copy .env.example .env.local        # Windows
# cp .env.example .env.local        # macOS/Linux

# 4. Start the app
npm run dev
```

Open <http://localhost:3000>. Dark mode follows your system setting and can be
toggled in the header.

Optional PostgreSQL via Docker:

```bash
docker run --name campusos-db -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=campusos -p 5432:5432 -d postgres:16
```

The Prisma CLI loads `.env` (not `.env.local`), so copy the example to `.env` as
well, set `DATABASE_URL` in both files, then run `npm run db:push`. Both are
gitignored.

## Environment variables

Documented in `.env.example`. Values are placeholders; never commit real ones.

| Variable | Purpose | Milestone 1 behavior |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection | Optional; only database commands need it |
| `ERP_CONNECTOR_MODE` | `demo` or `live` | `demo` only; `live` is rejected with a clear error |
| `ERP_BASE_URL`, `ERP_CLIENT_ID`, `ERP_CLIENT_SECRET_REF` | Future authorized integration | Left blank; secret *reference* only, never a secret value |
| `SUPABASE_URL`, `SUPABASE_BUCKET`, `SUPABASE_SERVICE_ROLE_KEY_REF` | Private submission storage | Unused |
| `REDIS_URL`, `WORKER_ENABLED` | BullMQ jobs | Unused |

## Database schema

Defined in `packages/database/prisma/schema.prisma`: `User` (with `Role`),
`StudentProfile`, `AttendanceRecord`, `Notice`, `Assignment`, `TimetableEvent`,
`ExaminationEvent`, `SyncRun`, `AuditLog`, and `ConnectionMetadata` (AES-GCM
ciphertext + KMS key reference). Records carry a `source` field and indexes on
user/date keys.

## Implemented features

- Premium responsive dashboard with welcome, overall attendance, subject-wise attendance, pending assignments, upcoming deadlines, recent notices, schedule (classes + exams) and synchronization status
- Light/dark themes, reusable component library, loading/error/empty states
- Attendance and deadline business logic with unit tests (75% threshold, urgency, sorting)
- Adapter interfaces for authentication, profile, attendance, notices, assignments/submission, timetable, exams and sync
- Explicitly labelled JECRC demo connector; authentication and submission throw `NotImplementedError`
- Placeholder pages for attendance, notices, assignments, timetable and settings (with filters)
- Zod-validated, rate-limited metadata-only file preflight API and redacted audit events
- Security and architecture documentation

## Pending integrations

- Official JECRC/Mastersoft API or approved SSO + data API (authorization required)
- Live authentication and session management (student authenticates through the university)
- Live attendance, notices, assignments, timetable and exam retrieval
- Assignment submission, automatic compression and deadline reminders
- Redis/BullMQ sync jobs, Supabase private storage, database-backed audit logs
- Distributed rate limiting, KMS secret integration, consent/retention flows

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js dev server |
| `npm run build` / `npm run start` | Production build / serve |
| `npm run typecheck` | Strict TypeScript check across workspaces |
| `npm test` | Run unit tests with Node's built-in test runner |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Push schema to local PostgreSQL |
| `npm run db:migrate` | Create a development migration |

## Deployment

Deploy `apps/web` to Vercel. Keep `ERP_CONNECTOR_MODE=demo` until an authorized
integration exists. Workers and the FastAPI scaffold should be hosted
independently; never place ERP secrets in the Next.js client bundle.

## Honesty note

No part of this repository performs an ERP login, solves a CAPTCHA, posts a form
to the university portal, or submits an assignment. Demo data is fictional and
is always labelled as such.

### Dependency audit note

`npm audit` reports four high-severity advisories in `deepmerge-ts` / `effect`,
which are pulled in only by the **Prisma 6 CLI** (`deepmerge-ts` used when
processing our own trusted schema at generate/migrate time). They are not part
of the running app or its server bundle. Migrating to Prisma 7 requires driver
adapters, a new generator target and `prisma.config.ts`; it is tracked in the
roadmap rather than rushed into the foundation milestone.
