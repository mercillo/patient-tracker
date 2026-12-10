# Patient Tracker — Requirements

A small full-stack web app that lets a provider enter and view patient information. Built as the Finni Health take-home.

**The prompt, in short:**
- Track first/middle/last name, date of birth, status (Inquiry, Onboarding, Active, Churned) and address.
- A frontend talks to a backend via APIs, and the backend stores data in a database.
- Use fictional data.
- Graded on **UI/UX, code quality, and decisions and assumptions.** About 2–3 hours.

> This is the plan the app was built from, updated to match what was built. The [README](README.md) has setup, key choices, assumptions and next steps.

---

## 1. Stack

| Layer | Choice |
|---|---|
| Framework | **Next.js (App Router) + TypeScript** |
| Backend API | Next.js **route handlers** (`app/api/patients/...`) |
| Database | **Supabase (hosted Postgres)** via `supabase-js`, called **only from the server** |
| DB types | `src/lib/database.types.ts`, hand-written in the format `supabase gen types` produces |
| Validation | **Zod**, one schema shared by the form and the API |
| Forms | React Hook Form + Zod resolver |
| Data loading | **SWR** |
| UI | **Tailwind** with a few hand-written components |
| Tests | Vitest |
| Hosting | **Vercel** (free tier), connected to the GitHub repo |

### Project structure
```
src/
  app/                       routes only, kept thin
    layout.tsx               app shell (header + content column)
    page.tsx                 /  patient list
    patients/new/page.tsx    /patients/new
    patients/[id]/page.tsx   /patients/:id  (detail + edit)
    api/patients/route.ts        GET list · POST create
    api/patients/[id]/route.ts   GET one · PATCH update
  components/
    ui/                      Button, Input, Select, Field, Alert, Skeleton
    patients/                PatientList, PatientTable, PatientForm, PatientDetail, StatusBadge
  lib/
    patients/
      schema.ts (+ .test.ts) shared Zod schema
      mapper.ts              DB rows ↔ API shape
      queries.ts             all database access
      search.ts              cleans search text, builds the name filter
      format.ts              names, dates and ages for display
      us-states.ts           state list for the dropdown and validation
      api-client.ts          fetch wrappers the UI calls
    api/responses.ts         shared 400 / 404 / 500 responses
    supabase/server.ts       server-only Supabase client
    use-debounced-value.ts   delays search until typing pauses
    database.types.ts        DB types
supabase/                    migrations + seed SQL
```

---

## 2. Assumptions

1. **A single provider uses the app, with no login.** Auth is out of scope for a take-home; it's listed under "Next steps."
2. **Data is fictional** and seeded on setup (24 patients across all four statuses).
3. **US addresses only.**
4. **One address per patient.**
5. **No hard delete.** "Churned" is the end of the patient lifecycle, and deleting health records is a compliance decision, not a UI button.
6. Any status can change to any other status. There are no enforced transitions.

## 3. Open questions sent to Finni

- [ ] Deadline?
- [ ] One address or several (home / mailing)?
- [ ] Auth in scope, or assume a single provider?

---

## 4. Data model

| Field | Type | Rules |
|---|---|---|
| `id` | `uuid` | Generated (`default gen_random_uuid()`) |
| `firstName` | string | Required, trimmed, 1–50 chars |
| `middleName` | string? | **Optional** (not everyone has one) |
| `lastName` | string | Required, trimmed, 1–50 chars |
| `dateOfBirth` | Postgres `date` (sent as `YYYY-MM-DD`) | Required, valid date, **not in the future**, not more than 120 years ago |
| `status` | Postgres enum `patient_status`: `INQUIRY` \| `ONBOARDING` \| `ACTIVE` \| `CHURNED` | Required, defaults to `INQUIRY` for a new patient |
| `street1` | string | Required |
| `street2` | string? | Optional (apt, suite) |
| `city` | string | Required |
| `state` | string | Required, 2-letter US state code (dropdown) |
| `zip` | string | Required, `12345` or `12345-6789` (a string, so leading zeros survive) |
| `createdAt` / `updatedAt` | `timestamptz` | Automatic (`default now()`; a trigger sets `updated_at` on update) |

Table: `patients`. DB columns are snake_case (`first_name`, `date_of_birth`, ...). One `toPatient()` mapper turns a row into the camelCase API shape, so the API doesn't leak DB naming.

**Security:** row level security (RLS) is enabled on `patients` with no public policies, and the server role is granted select, insert and update but not delete. Only the server, using the secret key (`src/lib/supabase/server.ts`, marked `server-only`), can read or write it.

---

## 5. API

| Method | Route | Purpose | Responses |
|---|---|---|---|
| `GET` | `/api/patients?status=ACTIVE&q=smith` | List, with optional status filter and name search | 200 · 400 |
| `POST` | `/api/patients` | Create | 201 · 400 with field errors |
| `GET` | `/api/patients/:id` | One patient | 200 · 404 |
| `PATCH` | `/api/patients/:id` | Update (including status changes) | 200 · 400 · 404 |

- Every request body is validated with the shared Zod schema. A failure returns `400` with `{ errors: { field: message } }`.
- Search (`q`) matches first, middle or last name, case-insensitive. It's split into words (up to 5), and every word must match one of the names, so "avery whit" finds Avery Whitlock. Characters with special meaning in a filter (such as `%`, `,`, `(` and `)`) are removed first, so user input can't inject extra filter terms.
- The list returns `{ patients, total }`, where `total` ignores the filters. Other routes return `{ patient }`.

---

## 6. UI / UX

### Pages
1. **Patient list** (`/`)
   - Table on desktop, cards on mobile. Columns: name, date of birth (with age), status, city/state.
   - **Search by name** + **filter by status** (all four statuses, plus "All"), with a count shown ("Showing 8 of 24 patients"). Both are kept in the URL.
   - **Status badges** with distinct colors (Inquiry, Onboarding, Active, Churned).
   - "Add patient" button. Click a row → detail page.
2. **Add patient** (`/patients/new`): a form with inline validation; on save → redirect to the detail page with a success message.
3. **Patient detail / edit** (`/patients/:id`): view all fields, an edit form, and a quick status change.

### States (each one designed, not left blank)
- **Loading:** skeleton rows.
- **Empty:** with no patients, "No patients yet" + an Add button. With no search or filter matches, "No patients match," + a clear-filters option.
- **Error:** a friendly message + retry. Form errors appear next to each field.
- **Saving:** the button is disabled while submitting, so it can't double-submit.

### Accessibility
Labels on every input, keyboard-usable controls, and status shown as text (not color alone).

---

## 7. Out of scope (state in the README as "Next steps")
- Authentication and per-provider data (multi-tenant): Supabase Auth plus RLS policies scoped to each provider, a natural next step since the data is already in Supabase.
- Audit log of who changed what (important for health data).
- HIPAA considerations: encryption at rest, access controls, hosting with a business associate agreement (BAA).
- Pagination (fine at this size; I'd add it on the API once lists grow).
- Adopt Next.js Cache Components once there's data worth caching (it becomes the default in the next major version).
- Status history / timeline, multiple addresses, phone and email, guardians.

---

## 8. Build plan (timeboxed to about 3 hours)

Validate each step before moving on.

| # | Step | Validate |
|---|---|---|
| 1 | Scaffold Next.js + TS + Tailwind; create a Supabase project; `supabase/migrations/0001_patients.sql` (table, enum, trigger, RLS), `0002_patients_grants.sql` (server access) + `supabase/seed.sql`; server client + database types | The Supabase table editor shows the seeded patients |
| 2 | Shared Zod schema + tests | `npm test` passes (bad DOB, missing fields, bad zip) |
| 3 | API route handlers (list/filter/search, create, get, patch) | Hit with `curl`: 200 / 201 / 400 / 404 as expected |
| 4 | Patient list page: table, search, status filter, badges, empty/loading states | Manual: filter + search combinations |
| 5 | Add form + detail/edit page with inline validation | Create, edit, change status; invalid input shows field errors |
| 6 | Polish: mobile layout, a11y pass, error states | DevTools phone width; tab through the form |
| 7 | Deploy to Vercel (env vars set); README: live URL, setup, assumptions, next steps, **"How to add a field" checklist** | The live URL works; a fresh clone runs with the documented commands |

## 9. Done checklist
- [x] Deployed URL in the README works (the reviewer's main path)
- [ ] Local setup works on a clean machine: create a free Supabase project → run both migrations and the seed SQL in the SQL editor → copy `.env.example` to `.env.local` (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`) → `npm install` → `npm run dev`
- [x] No secrets committed (`.env.local` is gitignored; only `.env.example` is in the repo)
- [x] `npm run typecheck`, `npm run lint`, `npm test` all pass
- [x] Every field in the prompt is captured, shown and editable
- [x] Validation runs on both client and server
- [x] Loading, empty and error states exist
- [x] README explains **setup, assumptions and next steps**
- [x] Only fictional data in the repo
