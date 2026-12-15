# Respo — Multi-Tenant Incident, On-Call & RBAC Backend

A TypeScript + Fastify backend service for **Incident Management**, **On-Call Schedules**, **Runbooks**, **Background Reporting**, **Audit Logging**, and **Multi-Tenant RBAC**, backed by **PostgreSQL (Prisma)**, **MongoDB (Mongoose)**, **Redis (`ioredis`)**, and **BullMQ**.

---

## Tech Stack

- **Runtime & Framework:** Node.js 22, TypeScript (`NodeNext` ESM), Fastify v5
- **Validation & API Docs:** `@sinclair` / TypeBox schemas + Ajv runtime validation, `@fastify/swagger` + `@fastify/swagger-ui` (`/docs`)
- **Authentication & Security:** Scrypt password hashing, `@fastify/jwt` signed tokens wrapped inside **AES-256-GCM** encryption, SHA-256 hashed refresh tokens with rotation & Redis session revocation, `@fastify/rate-limit` (Redis-backed when available)
- **Databases:**
  - **PostgreSQL + Prisma:** `Organisation`, `User`, `RefreshToken`, `OrgMember`, `Service`, `OnCallSchedule`, `Incident`
  - **MongoDB + Mongoose:** `IncidentTimelines`, `Runbooks`, `AuditLogs` (30-day TTL), `SuperAdminAlerts` (31-day TTL)
- **Caching & Background Jobs:** Redis (`ioredis`) + BullMQ workers (`ReportWorker`, buffered batch `AuditLogWorker`, buffered batch `SuperAdminAlertWorker`) + Bull Board (`/admin/queues`)
- **Logging:** Pino multistream (`stdout` in all modes + `./logs/app.log` in non-production) with secret redaction

---

## Project Structure

```text
src/
├── apps/                  # Modular HTTP domains (types, helpers, handlers, router)
│   ├── admin/             # Super-admin platform & observability endpoints (/api/admin/v1)
│   ├── auth/              # Register, login, refresh rotation, logout, /me (/api/auth/v1)
│   ├── organisations/     # Organisations, memberships, org audit logs (/api/orgs/v1)
│   ├── services/          # Services & on-call schedules (/api/services/v1)
│   ├── incidents/         # Incident lifecycle & Mongo timelines (/api/incidents/v1)
│   ├── runbooks/          # Runbooks CRUD & execution logging (/api/runbooks/v1)
│   └── reports/           # Async BullMQ report jobs & cached summaries (/api/reports/v1)
├── data/
│   ├── factories/         # Repository singleton providers
│   ├── models/            # Prisma schema + migrations and Mongoose models
│   ├── repositories/      # Consolidated Postgres & MongoDB repositories (+ read cache-aside)
│   └── scripts/           # Realistic database seed script (fake_data_insertion.ts)
├── helpers/               # Shared RBAC evaluation and org-resolution helpers
├── infra/
│   ├── cache/             # Redis client wrapper + Lua atomic list batching
│   └── job/               # BullMQ base queues/workers & buffered batch workers
├── middleware/            # Auth, SuperAdmin, RBAC access check, audit trail & alert hooks
├── plugin/                # Env config, DB connector, crypto, workers, Swagger, rate limit
├── types/                 # Shared enums, constants, common TypeBox schemas/types
└── utils/                 # Shared utilities (errors, pagination, slugs, Redis key helpers)
```

---

## Environment Variables

Copy `.env.example` to `.env` and populate values matching [`ConfigSchema`](src/plugin/config.ts):

```env
PORT=4000
HOST=0.0.0.0
NODE_ENV=development

ENCRYPTION_SECRET=change-this-encryption-secret-min-8-chars
JWT_SECRET=change-this-jwt-secret-min-8-chars

REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_RETRY_IN_MILLISECONDS=2000

MONGODB_NAME=respo_logs
MONGODB_URL=mongodb://127.0.0.1:27017

POSTGRES_DB_URL=postgresql://respo:respo_dev_password@127.0.0.1:5432/respo_db?schema=public
```

---

## Running Locally

1. **Install dependencies & generate Prisma client:**
   ```bash
   npm install
   npm run prisma:generate
   ```

2. **Apply Postgres migrations & seed dev data:**
   ```bash
   npm run prisma:migrate
   npm run db:fakeData
   ```

3. **Start the dev server (or compiled production build):**
   ```bash
   npm run dev
   # or compiled dist/ build:
   npm run start:build
   ```

4. **Verify lint & TypeScript build:**
   ```bash
   npm run lint && npm run build
   ```

---

## Running with Docker Compose

A multi-stage `Dockerfile` and `docker-compose.yml` are included to run PostgreSQL, MongoDB, Redis, automated Prisma migrations, and the Fastify API container together:

- **Start full stack in foreground (`docker compose up --build`):**
  ```bash
  npm run docker:up
  ```
- **Start in background & tail API logs:**
  ```bash
  npm run docker:up:d
  npm run docker:logs
  ```
- **Seed sample RBAC/incident data inside Docker:**
  ```bash
  npm run docker:seed
  ```
- **Stop containers (keeping DB volumes) or wipe volumes too:**
  ```bash
  npm run docker:down
  # or wipe DB data:
  docker compose down -v
  ```
- **Export API container image as a standalone `.tar` archive (`respo-api.tar`):**
  ```bash
  npm run docker:export
  # Recipient loads it with:
  docker load -i respo-api.tar
  ```

---

## Documentation, Queues & Testing

- **Interactive API Docs (Swagger UI):** `http://localhost:4000/docs` (OpenAPI JSON: `/docs/json`)
- **BullMQ Dashboard (non-production):** `http://localhost:4000/admin/queues`
- **Health Check:** `GET http://localhost:4000/health`
- **Multi-role `.http` Test Suite:** Open [Requests/apiTest.http](Requests/apiTest.http) with VS Code REST Client after running `npm run db:fakeData`.

### Default Seeded Accounts (`npm run db:fakeData`)

| Email | Password | Role / Scope |
| --- | --- | --- |
| `superadmin@platform.dev` | `SuperSecret123!` | Platform `SUPER_ADMIN` |
| `alice@respo.dev` | `Password123!` | Org 1 (`Respo`) `OWNER` |
| `bob@respo.dev` | `Password123!` | Org 1 (`Respo`) `ADMIN` |
| `charlie@respo.dev` | `Password123!` | Org 1 (`Respo`) `RESPONDER` |
| `dana@respo.dev` | `Password123!` | Org 1 (`Respo`) `VIEWER` |
| `disabled@respo.dev` | `Password123!` | Inactive user (`401` on login) |

---

## RBAC Permission Summary

- **`SUPER_ADMIN`:** Bypasses org permission matrix (`checkSuperAdminMiddleware` guards `/api/admin/v1/*`; `checkAccessMiddleware` fast-paths verified super admins).
- **Org Creation (`POST /api/orgs/v1`):** Any active authenticated user can create a new organisation and automatically become its `OWNER`.
- **`OWNER`:** Full org CRUD (including org delete and managing `OWNER` memberships), members, services, schedules, incidents, timelines, runbooks, org audit logs (`READ`), reports (`CREATE`, `READ`).
- **`ADMIN`:** Same as `OWNER` except cannot delete the organisation, delete timeline entries, or assign/modify `OWNER` memberships.
- **`RESPONDER`:** Read org/members/services/schedules/reports; `CREATE`/`READ`/`UPDATE` on incidents & timelines; `READ`/`UPDATE` (execute) on runbooks.
- **`VIEWER`:** `READ`-only access across org resources (no org audit-log access or write mutations).

---

## Rate Limiting & Logging

- **Rate Limiting (`@fastify/rate-limit`):** `100 req/min` globally (backed by Redis when connected, in-memory fallback otherwise), and `20 req/min` on `POST /api/auth/v1/register`, `POST /api/auth/v1/login`, and `POST /api/auth/v1/refresh-token`. `/health`, `/docs`, and `/admin/queues` are excluded.
- **Logging (`src/logger.ts`):** Unified `appLogger` shared with Fastify (`loggerInstance: appLogger`). Writes JSON logs with secret redaction to `stdout` in all environments and additionally to `./logs/app.log` when `NODE_ENV !== 'production'`.
