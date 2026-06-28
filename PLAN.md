# Customer Feedback Hub — Project Plan

A B2B/enterprise platform for collecting, analyzing, and acting on customer
feedback (surveys, NPS, and free-text comments), with AI-powered theme
extraction. Portfolio project built on the same stack as the email-triage app.

> Status: **Implemented** — see `README.md` for setup and demo accounts.
> Phases 1–8 are built (scaffold, schema+seed, data layer, queue + detail,
> mutations + audit, auth + RBAC, dashboard + CSV, admin). AI triage (phase 9)
> and the deeper test/deploy polish (phase 10) remain optional follow-ups.

---

## 1. Goal & value proposition

Enterprises drown in customer feedback across surveys, support, and reviews —
but struggle to turn it into action. This app collects feedback, computes the
metrics leaders care about (**NPS, CSAT, trends**), and uses a **local LLM to
auto-tag themes and sentiment** from free-text so teams see *what* customers are
saying and *how they feel* — at a glance.

**Target persona:** a Product/CX team at a SaaS company wanting to quantify and
theme thousands of pieces of feedback.

---

## 2. Tech stack (identical to email-triage app)

- **Next.js (App Router) + TypeScript** — full-stack (Route Handlers + Server Actions).
- **Tailwind CSS** — clean, minimal, startup-style UI.
- **SQLite + Drizzle ORM** — local-only, single-file DB (`feedback.db`), zero infra.
- **Auth.js (NextAuth)** — auth + roles (admin / analyst / viewer).
- **Local Ollama** — theme extraction, sentiment, and short summaries from free-text comments (Zod-validated structured output).
- **Recharts** — NPS/CSAT trends and theme breakdowns.

---

## 3. Core concepts

- **Survey** — a named collection of questions (NPS, CSAT, rating, free-text).
- **Response** — one submission to a survey (score(s) + free-text + metadata).
- **Theme** — an AI- or human-assigned topic (e.g., "pricing", "onboarding", "performance").
- **Segment** — a way to slice responses (plan tier, region, channel).

---

## 4. Roles (RBAC)

| Role       | Capabilities                                                   |
| ---------- | -------------------------------------------------------------- |
| `viewer`   | View dashboards and read-only reports                          |
| `analyst`  | Everything viewers can + manage themes, tag responses, export  |
| `admin`    | Manage surveys, users/roles, segments, run AI analysis         |

---

## 5. Data model (Drizzle schema)

- **organizations** — id, name (multi-tenancy scope).
- **users** — id, orgId, name, email, role.
- **surveys** — id, orgId, name, type (`nps | csat | custom`), status (`draft | live | closed`), createdAt.
- **questions** — id, surveyId, prompt, type (`nps | csat | rating | text | choice`), order.
- **responses**
  - id, orgId, surveyId, submittedAt
  - npsScore (0–10, nullable), csatScore (1–5, nullable)
  - comment (free text, nullable)
  - sentiment: `positive | neutral | negative` (nullable until analyzed)
  - segmentJson (plan, region, channel)
  - analysisSource: `none | rules | llm`
- **answers** — id, responseId, questionId, valueText / valueNumber.
- **themes** — id, orgId, name, color.
- **response_themes** — responseId, themeId (many-to-many), source (`ai | manual`).

---

## 6. Routes & pages

**Public**
- `/s/:surveyId` — public survey response form (the data-collection entry point).
- `/login`.

**App (authenticated)**
- `/` — overview dashboard: NPS, CSAT, response volume, sentiment split, top themes.
- `/surveys` — list of surveys + status; create/edit (admin).
- `/surveys/:id` — survey results: score distribution, trend over time, comment feed.
- `/responses` — all responses: filter by survey/segment/sentiment/theme, search, export CSV.
- `/responses/:id` — single response detail + assigned themes + sentiment.
- `/themes` — manage themes; see volume + sentiment per theme.
- `/admin/users` — manage users & roles.

---

## 7. Metrics & analysis

- **NPS** = %promoters (9–10) − %detractors (0–6).
- **CSAT** = % of responses rated 4–5 (of 5).
- **Trends** — NPS/CSAT over time, by segment.
- **AI theme extraction** — for each free-text comment, Ollama returns:
  `{ themes: string[], sentiment, summary, confidence }` (Zod-validated), matched
  to existing themes or proposed as new ones for analyst approval.
- **Rule-based fallback** — keyword tagging + simple sentiment when Ollama is unavailable.

---

## 8. Server actions / API

- `submitResponse` (public) — validate + store; queue for analysis.
- `analyzeResponse` / `analyzeBatch` — run AI/rules over untagged comments; set sentiment + themes.
- `createSurvey`, `updateSurvey`, `publishSurvey`, `closeSurvey`.
- `createTheme`, `assignTheme`, `removeTheme`.
- `GET /api/responses` — filtered/paginated list (powers `/responses` + export).

---

## 9. Enterprise features to showcase

- **RBAC** across UI + server actions.
- **Multi-tenancy** — all queries scoped by `orgId`.
- **Batch AI processing** — analyze feedback in batches (manual button or cron), with `analysisSource` tracking.
- **Dashboards + CSV export.**
- **Public + internal split** — anonymous response form vs. authenticated analytics.
- **Segmentation** — slice every metric by plan/region/channel.

---

## 10. Build order (phased)

1. **Scaffold** — Next.js + TS + Tailwind; Drizzle + SQLite; `serverExternalPackages` for better-sqlite3.
2. **Schema + seed** — orgs, users, a sample NPS + CSAT survey, and ~200 realistic responses with comments.
3. **Public response form** — `/s/:surveyId` collects and stores responses.
4. **Responses list + detail (read-only)** — filters, search, comment feed.
5. **Metrics + dashboard** — NPS/CSAT/trends/sentiment with Recharts.
6. **AI theme & sentiment engine** — Ollama + Zod + rule-based fallback; batch analysis.
7. **Theme management** — CRUD, per-theme analytics, manual tagging.
8. **Auth + RBAC** — Auth.js, roles, gated routes.
9. **Survey builder (admin).**
10. **Polish** — empty/loading/error states, tests, README + screenshots, deploy.

---

## 11. Stretch ideas

- Embeddable feedback widget (script tag) for any website.
- Alerting on NPS drops or spikes in a negative theme.
- Semantic search over comments using Ollama embeddings.
- Auto-generated weekly "voice of customer" summary.

---

## 12. Out of scope (for now)

- Real integrations (Zendesk, Intercom, app-store reviews) — mock/seed first.
- Email-sending of surveys.
- Billing.
