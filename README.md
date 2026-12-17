# Multi-Organisation, Incident, On-Call Backend

A TypeScript + Fastify backend service for **Incident Management**, **On-Call Schedules**, **Runbooks**, **Background Reporting**, **Audit Logging**, and **Multi-Tenant RBAC**, backed by **PostgreSQL (Prisma)**, **MongoDB (Mongoose)**, **Redis (`ioredis`)**, and **BullMQ**.

---

## Tech Stack

- **Runtime & Framework:** Node.js 26, TypeScript (`NodeNext` ESM), Fastify v5
- **Validation & API Docs:** `@sinclair` / TypeBox schemas + Ajv runtime validation, `@fastify/swagger` + `@fastify/swagger-ui` (`/docs`)
- **Authentication & Security:** Scrypt password hashing, `@fastify/jwt` signed tokens wrapped inside **AES-256-GCM** encryption, SHA-256 hashed refresh tokens with rotation & Redis session revocation, `@fastify/rate-limit` (Redis-backed when available)
- **Databases:**
  - **PostgreSQL + Prisma:** `Organisation`, `User`, `RefreshToken`, `OrgMember`, `Service`, `OnCallSchedule`, `Incident`
  - **MongoDB + Mongoose:** `IncidentTimelines`, `Runbooks`, `AuditLogs` (30-day TTL), `SuperAdminAlerts` (31-day TTL)
- **Caching & Background Jobs:** Redis (`ioredis`) + BullMQ workers (`ReportWorker`, buffered batch `AuditLogWorker`, buffered batch `SuperAdminAlertWorker`, streaming `CsvWorker`) + Bull Board (`/admin/queues`)
- **Logging:** Pino multistream (`stdout` in all modes + `./logs/app.log` in non-production) with secret redaction

---

## Project Structure

```text
src/
├── apps/                  # Modular HTTP domains (types, helpers, handlers, router)
│   ├── admin/             # Super-admin platform & observability endpoints (/api/admin/v1)
│   ├── auth/              # Register, login, refresh rotation, logout, /me (/api/auth/v1)
│   ├── csv/               # Streaming huge CSV downloads & batch-sampled user imports (/api/csv/v1)
│   ├── organisations/     # Organisations, memberships, org audit logs (/api/orgs/v1)
│   ├── services/          # Services & on-call schedules (/api/services/v1)
│   ├── incidents/         # Incident lifecycle & Mongo timelines (/api/incidents/v1)
│   ├── runbooks/          # Runbooks CRUD & execution logging (/api/runbooks/v1)
│   └── reports/           # Async BullMQ report jobs & cached summaries (/api/reports/v1)
├── data/
│   ├── factories/         # Repository singleton providers
│   ├── models/            # Prisma schema + migrations and Mongoose models
│   ├── repositories/      # Consolidated Postgres & MongoDB (+ read cache-aside)
│   └── scripts/           # Realistic database seed script (fake_data_insertion.ts)
├── helpers/               # Shared RBAC evaluation and CSV path/URL sanitization helpers
├── infra/
│   ├── cache/             # Redis client wrapper + Lua atomic list batching
│   └── job/               # BullMQ queues/workers (Report, AuditLog, Alert, & csv/ worker)
├── middleware/            # Auth, SuperAdmin, RBAC access check, audit trail & alert hooks
├── plugin/                # Env config, DB connector, crypto, workers, Swagger, rate limit
├── services/              # Streaming domain services (CsvDownloadService, CsvImportService)
├── types/                 # Shared enums, centralized constants.ts, common TypeBox schemas/types
└── utils/                 # Shared utilities (errors, pagination, slugs, Redis key helpers)
```

---

## ER Diagrams for Postgresql

```mermaid
erDiagram
    User {
        string      id                   PK
        string      name
        string      email
        string?     passwordHash
        string      systemRole
        boolean     isActive
        DateTime    createdAt
        DateTime    updatedAt
    }
    Organisation {
        int         id                   PK
        string      name
        string      slug
        int         monthlyAlertQuota
        boolean     isSuspended
        DateTime    createdAt
        DateTime    updatedAt
    }
    RefreshToken {
        string      id                   PK
        string      userId               FK
        string      tokenHash
        DateTime    createdAt
        DateTime    expiresAt
        DateTime?   revokedAt
    }
    OrgMember {
        int         id                   PK
        string      userId               FK
        int         orgId                FK
        string      role
        DateTime    joinedAt
    }
    Service {
        int         id                   PK
        int         orgId                FK
        string      name
        string      slug
        string      serviceTier
        int         slaResponseMins
        DateTime    createdAt
        DateTime    updatedAt
    }
    OnCallSchedule {
        int         id                   PK
        int         serviceId            FK
        string      userId               FK
        int         priorityLevel
        DateTime    shiftStart
        DateTime    shiftEnd
    }
    Incident {
        int         id                   PK
        int         orgId                FK
        int         serviceId            FK
        string?     assigneeId           FK
        string      fingerprint
        string      title
        string      severity
        string      status
        DateTime    triggeredAt
        DateTime?   acknowledgedAt
        DateTime?   resolvedAt
    }
    User ||--o{ RefreshToken : has
    User ||--o{ OrgMember : belongs
    Organisation ||--|{ OrgMember : members
    Organisation ||--o{ Service : owns
    Service ||--o{ OnCallSchedule : has
    User ||--o{ OnCallSchedule : assigned
    Organisation ||--o{ Incident : has
    Service ||--o{ Incident : generates
    User o|--o{ Incident : assigned
```

```mermaid
flowchart LR
    User[User]
    Organisation[Organisation]
    RefreshToken[RefreshToken]
    OrgMember[OrgMember]
    Service[Service]
    OnCallSchedule[OnCallSchedule]
    Incident[Incident]

    U_id(["id (PK)"])
    U_name(["name"])
    U_email(["email (UNIQUE)"])
    U_password(["passwordHash?"])
    U_role(["systemRole"])
    U_active(["isActive"])
    U_created(["createdAt"])
    U_updated(["updatedAt"])

    User --- U_id
    User --- U_name
    User --- U_email
    User --- U_password
    User --- U_role
    User --- U_active
    User --- U_created
    User --- U_updated

    O_id(["id (PK)"])
    O_name(["name"])
    O_slug(["slug (UNIQUE)"])
    O_quota(["monthlyAlertQuota"])
    O_suspended(["isSuspended"])
    O_created(["createdAt"])
    O_updated(["updatedAt"])

    Organisation --- O_id
    Organisation --- O_name
    Organisation --- O_slug
    Organisation --- O_quota
    Organisation --- O_suspended
    Organisation --- O_created
    Organisation --- O_updated

    RT_id(["id (PK)"])
    RT_userId(["userId (FK)"])
    RT_hash(["tokenHash (UNIQUE)"])
    RT_created(["createdAt"])
    RT_expires(["expiresAt"])
    RT_revoked(["revokedAt?"])

    RefreshToken --- RT_id
    RefreshToken --- RT_userId
    RefreshToken --- RT_hash
    RefreshToken --- RT_created
    RefreshToken --- RT_expires
    RefreshToken --- RT_revoked

    OM_id(["id (PK)"])
    OM_userId(["userId (FK)"])
    OM_orgId(["orgId (FK)"])
    OM_role(["role"])
    OM_joined(["joinedAt"])

    OrgMember --- OM_id
    OrgMember --- OM_userId
    OrgMember --- OM_orgId
    OrgMember --- OM_role
    OrgMember --- OM_joined

    S_id(["id (PK)"])
    S_orgId(["orgId (FK)"])
    S_name(["name"])
    S_slug(["slug"])
    S_tier(["tier"])
    S_sla(["slaResponseMins"])
    S_created(["createdAt"])
    S_updated(["updatedAt"])

    Service --- S_id
    Service --- S_orgId
    Service --- S_name
    Service --- S_slug
    Service --- S_tier
    Service --- S_sla
    Service --- S_created
    Service --- S_updated

    OC_id(["id (PK)"])
    OC_serviceId(["serviceId (FK)"])
    OC_userId(["userId (FK)"])
    OC_priority(["priorityLevel"])
    OC_start(["shiftStart"])
    OC_end(["shiftEnd"])

    OnCallSchedule --- OC_id
    OnCallSchedule --- OC_serviceId
    OnCallSchedule --- OC_userId
    OnCallSchedule --- OC_priority
    OnCallSchedule --- OC_start
    OnCallSchedule --- OC_end

    I_id(["id (PK)"])
    I_orgId(["orgId (FK)"])
    I_serviceId(["serviceId (FK)"])
    I_assigneeId(["assigneeId? (FK)"])
    I_fingerprint(["fingerprint"])
    I_title(["title"])
    I_severity(["severity"])
    I_status(["status"])
    I_triggered(["triggeredAt"])
    I_ack(["acknowledgedAt?"])
    I_resolved(["resolvedAt?"])

    Incident --- I_id
    Incident --- I_orgId
    Incident --- I_serviceId
    Incident --- I_assigneeId
    Incident --- I_fingerprint
    Incident --- I_title
    Incident --- I_severity
    Incident --- I_status
    Incident --- I_triggered
    Incident --- I_ack
    Incident --- I_resolved

    R_refresh{has tokens}
    R_membership{membership}
    R_orgmembers{has members}
    R_services{owns}
    R_schedule{has schedules}
    R_assigned{assigned to}
    R_incidents{has incidents}
    R_generates{generates}
    R_assignee{assignee}

    User --- R_refresh
    R_refresh --- RefreshToken

    User --- R_membership
    R_membership --- OrgMember

    Organisation --- R_orgmembers
    R_orgmembers --- OrgMember

    Organisation --- R_services
    R_services --- Service

    Service --- R_schedule
    R_schedule --- OnCallSchedule

    User --- R_assigned
    R_assigned --- OnCallSchedule

    Organisation --- R_incidents
    R_incidents --- Incident

    Service --- R_generates
    R_generates --- Incident

    User --- R_assignee
    R_assignee --- Incident

    classDef entity fill:#dbeafe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a
    classDef attribute fill:#ffffff,stroke:#64748b,stroke-width:1px,color:#334155
    classDef relationship fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f

    class User,Organisation,RefreshToken,OrgMember,Service,OnCallSchedule,Incident entity

    class U_id,U_name,U_email,U_password,U_role,U_active,U_created,U_updated attribute
    class O_id,O_name,O_slug,O_quota,O_suspended,O_created,O_updated attribute
    class RT_id,RT_userId,RT_hash,RT_created,RT_expires,RT_revoked attribute
    class OM_id,OM_userId,OM_orgId,OM_role,OM_joined attribute
    class S_id,S_orgId,S_name,S_slug,S_tier,S_sla,S_created,S_updated attribute
    class OC_id,OC_serviceId,OC_userId,OC_priority,OC_start,OC_end attribute
    class I_id,I_orgId,I_serviceId,I_assigneeId,I_fingerprint,I_title,I_severity,I_status,I_triggered,I_ack,I_resolved attribute

    class R_refresh,R_membership,R_orgmembers,R_services,R_schedule,R_assigned,R_incidents,R_generates,R_assignee relationship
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
- **BullMQ Dashboard (non-production):** `http://localhost:4000/admin/queues` (`REPORT`, `AUDIT_LOG`, `SUPER_ADMIN_ALERT`, `CSV`)
- **Health Check:** `GET http://localhost:4000/health`
- **Multi-role `.http` Test Suite:** Open [Requests/apiTest.http](Requests/apiTest.http) with VS Code REST Client after running `npm run db:fakeData` (Section 10 covers large CSV download/upload tests and `curl` streaming commands).

---

## Large CSV Streaming & Batch Import (`/api/csv/v1`)

Both CSV endpoints are restricted to `SUPER_ADMIN`, backed by the shared `CSV` BullMQ queue/worker (`CsvQueue`, `CsvWorker`, `CsvProcessor`), and store working files under gitignored `./storage/csv/`.

- **`POST /api/csv/v1/download`:** Accepts `{ "url": "...", "fileName?": "..." }`, validates `http`/`https` URLs and safe filenames, queues a `DOWNLOAD_CSV` job, and returns `202 Accepted` immediately so large downloads (100–500MB+) never time out the HTTP request. `CsvDownloadService` streams the remote body to a `.part` file, reports progress every 2 MB, and atomically renames on completion.
- **`POST /api/csv/v1/upload`:** Enforces auth and `SUPER_ADMIN` checks in `onRequest` before reading payload bytes (`1 GiB` route `bodyLimit`), supports raw binary streams (`text/csv`, `application/csv`, `application/octet-stream`, `text/plain`), streaming `multipart/form-data`, or `application/json` `{ "fileName": "..." }` for files already downloaded into `./storage/csv/`, and returns `202 Accepted` immediately.
- **1-per-Batch Sampling (`CsvImportService`):** Streams CSV rows with `csv-parse`, keeps **1 representative user per 1,000-row batch** (discarding the remaining 999 rows in constant memory), and bulk-inserts sampled users into PostgreSQL `users` via `createMany` (`skipDuplicates: true`).

---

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

- **`SUPER_ADMIN`:** Bypasses org permission matrix (`checkSuperAdminMiddleware` guards `/api/admin/v1/*` and `/api/csv/v1/*`; `checkAccessMiddleware` fast-paths verified super admins).
- **Org Creation (`POST /api/orgs/v1`):** Any active authenticated user can create a new organisation and automatically become its `OWNER`.
- **`OWNER`:** Full org CRUD (including org delete and managing `OWNER` memberships), members, services, schedules, incidents, timelines, runbooks, org audit logs (`READ`), reports (`CREATE`, `READ`).
- **`ADMIN`:** Same as `OWNER` except cannot delete the organisation, delete timeline entries, or assign/modify `OWNER` memberships.
- **`RESPONDER`:** Read org/members/services/schedules/reports; `CREATE`/`READ`/`UPDATE` on incidents & timelines; `READ`/`UPDATE` (execute) on runbooks.
- **`VIEWER`:** `READ`-only access across org resources (no org audit-log access or write mutations).

---

## Rate Limiting & Logging

- **Rate Limiting (`@fastify/rate-limit`):** `100 req/min` globally (backed by Redis when connected, in-memory fallback otherwise), and `20 req/min` on `POST /api/auth/v1/register`, `POST /api/auth/v1/login`, and `POST /api/auth/v1/refresh-token`. `/health`, `/docs`, and `/admin/queues` are excluded.
- **Logging (`src/logger.ts`):** Unified `appLogger` shared with Fastify (`loggerInstance: appLogger`). Writes JSON logs with secret redaction to `stdout` in all environments and additionally to `./logs/app.log` when `NODE_ENV !== 'production'`.
