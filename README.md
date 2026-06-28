# Internal Helpdesk & Ticketing System

A full-stack internal helpdesk where employees submit IT / HR / Facilities
requests and agents triage, assign, and resolve them against SLAs. Built to
showcase the enterprise concerns that matter in real support tools:
**role-based access, SLA tracking, an immutable audit log, multi-tenant
scoping, and operational dashboards.**

> Portfolio project. Runs entirely locally on a single SQLite file — zero infra.

---

## Features

- **Ticket lifecycle** — submit → triage → assign → resolve → close, with status
  and priority controls and optimistic, server-action-driven updates.
- **Role-based access control (RBAC)** — `employee`, `agent`, `manager`, `admin`,
  enforced in both the UI and every server action.
- **SLA tracking** — per-priority response/resolve targets, live countdown timers,
  and breach highlighting across the queue, ticket detail, and dashboard.
- **Immutable audit log** — every create / comment / assignment / status / priority
  change is recorded with who, what, and when, and shown on the ticket.
- **Triage queue** — filter by status, priority, team, assignee, and free-text
  search; sort by priority or SLA; paginated.
- **Dashboards** — KPIs (active tickets, SLA breaches, avg first response, avg
  resolution) plus charts for volume, priority, status, and category. CSV export.
- **Admin panel** — manage user roles and teams, category routing defaults, and
  SLA policies.
- **Multi-tenancy** — all queries are scoped by `orgId`.

---

## Tech stack

| Concern        | Choice                                             |
| -------------- | -------------------------------------------------- |
| Framework      | Next.js (App Router) + TypeScript                  |
| Styling        | Tailwind CSS v4                                     |
| Database       | SQLite via `better-sqlite3`                         |
| ORM            | Drizzle ORM + drizzle-kit                          |
| Auth           | Cookie session (signed JWT via `jose`) + `bcryptjs` |
| Validation     | Zod                                                |
| Charts         | Recharts                                           |

> **Auth note:** the plan called for Auth.js. To keep the build dependency-light
> and fully compatible with the latest Next.js, authentication is implemented as
> a small, self-contained session layer (httpOnly signed-JWT cookie + bcrypt
> password hashes) in [`lib/auth.ts`](lib/auth.ts). The RBAC model in
> [`lib/rbac.ts`](lib/rbac.ts) is independent of the auth mechanism.

---

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Create the database schema and seed demo data
npm run db:reset

# 3. Run the dev server
npm run dev
```

The dev server automatically picks the **first free port starting at 3000**
(so it never collides with another running app) and prints the chosen URL, e.g.
`> launching on free port 3002`. Set `BASE_PORT` to change where the search
starts, e.g. `BASE_PORT=4000 npm run dev`.

### Demo accounts

All seeded accounts share the password **`password123`**.

| Role     | Email                     | Can do                                          |
| -------- | ------------------------- | ----------------------------------------------- |
| Admin    | `admin@northwind.test`    | Everything, incl. user/category/SLA management  |
| Manager  | `manager@northwind.test`  | Queue, dashboards, reassign across teams        |
| Agent    | `riley@northwind.test`    | Claim, assign, change status/priority, comment  |
| Employee | `jordan@northwind.test`   | Submit and track their own requests             |

---

## Scripts

| Script             | Description                                             |
| ------------------ | ------------------------------------------------------- |
| `npm run dev`      | Start the dev server                                    |
| `npm run build`    | Production build (also type-checks)                     |
| `npm run start`    | Run the production build                                |
| `npm run db:push`  | Apply the Drizzle schema to the SQLite file             |
| `npm run db:seed`  | Seed demo data (orgs, users, ~50 tickets, audit log)    |
| `npm run db:reset` | Drop the DB file, re-push the schema, and re-seed       |
| `npm run db:studio`| Open Drizzle Studio to browse the database              |

---

## Project structure

```
app/
  actions/            Server actions (auth, ticket mutations, admin)
  admin/              Admin panel (users, categories, SLA) + layout
  api/                Route handlers: GET /api/tickets, GET /api/export (CSV)
  login/              Login page + form
  queue/              Triage queue + filters
  tickets/            New ticket form + ticket detail
  dashboard/          Metrics + charts
components/           Shared UI (AppShell, badges, table, controls, charts)
lib/
  db/                 Drizzle schema, connection, seed/reset scripts
  data/               Typed read queries (tickets, lookups, dashboard)
  auth.ts             Session + password helpers
  rbac.ts             Capability checks
  audit.ts            Audit-log writer + SLA target lookup
  sla.ts              SLA state/countdown logic
  constants.ts        Domain enums, labels, colors
```

---

## Configuration

Copy `.env.example` to `.env.local` and set a strong `AUTH_SECRET` (a dev
fallback is used if unset, which is fine for local exploration but not for
deployment).

---

## Out of scope (for now)

- Real email / Slack integrations (mocked).
- File attachment storage (schema exists; uploads are not wired up).
- Billing / payments and mobile apps.
