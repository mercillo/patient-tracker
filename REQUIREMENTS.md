# Patient Tracker — Requirements

A small full-stack web app that lets a provider enter and view patient information. Built as the Finni Health take-home.

**The prompt, in short:**
- Track first/middle/last name, date of birth, status (Inquiry, Onboarding, Active, Churned) and address.
- A frontend talks to a backend via APIs, and the backend stores data in a database.
- Use fictional data.
- Graded on **UI/UX, code quality, and decisions and assumptions.** About 2–3 hours.

> Items marked **(decide)** are my proposed defaults. Confirm or change them before building, and record the final call in the README's Decisions section.

---

## 1. Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | One full-stack app: React UI and API route handlers in the same repo, typed end to end. The prompt encourages frameworks that simplify things |
| Backend API | Next.js **route handlers** (`app/api/patients/...`) | A real HTTP API the frontend calls with `fetch`, so the frontend → API → DB split stays explicit. The browser never talks to Supabase directly |
| Database | **Supabase (hosted Postgres)** via `supabase-js`, called **only from the server** | A real Postgres with no ORM layer to learn, a table editor for viewing data, and `ilike` for case-insensitive name search. It's also one of the tools the prompt suggests. Chosen over Firebase because patients are fixed-shape rows, and Firestore can't do case-insensitive substring search natively |
| DB types | `supabase gen types typescript` → `src/lib/database.types.ts` | Typed queries without an ORM |
| Validation | **Zod**, one schema shared by the form and the API | The same rules run on both sides, and the API never trusts the client |
| Forms | React Hook Form + Zod resolver | Inline field errors with little code |
| UI | Tailwind (+ shadcn/ui components) **(decide; leaning yes)** | Accessible, consistent components fast. shadcn copies component source into the repo, so I own and can explain every component |
| Tests | Vitest | Validation schema + API handler tests |
| Hosting | **Vercel** (free tier), connected to the GitHub repo | API routes need a server, so a static host like GitHub Pages won't work. Vercel runs Next.js with no config, deploys on every push and gives each PR a preview URL. Secrets are stored as Vercel environment variables |

### Rendering
- **`cacheComponents` / `partialPrefetching` are off.** Pages fetch from our own API routes at request time, so there's nothing to cache yet, and plain request-time rendering is easier to reason about and debug. Next.js plans to turn these on by default in its next major version; adopting them is a "Next steps" item.

### Project structure
Flat `src/` layout, the conventional Next.js shape. Feature folders would be over-built for one entity; I'd move to them once there's a second domain.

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
    ui/                      shadcn components (Button, Input, Select, Badge)
    patients/                PatientTable, PatientForm, StatusBadge
  lib/
    patients/
      schema.ts (+ .test.ts) shared Zod schema
      mapper.ts              DB row → API shape (toPatient)
      api-client.ts          fetch wrappers the UI calls
    supabase/server.ts       server-only Supabase client
    database.types.ts        DB types
supabase/                    migrations + seed SQL
```

### Working rules (the next round is extending this code by hand, without AI)
- Every library earns its place, and I can explain what it does for me and what I'd write without it.
- Boring, explicit patterns over clever ones: one file per step in the field chain (migration → `database.types.ts` → Zod schema → mapper → API → form → list/detail).
- Tests on the schema and API so changes can be checked live with `npm test`.
- Before the interview: add one field (e.g. `phone`) by hand, without AI, following the README checklist.

---

## 2. Assumptions

1. **A single provider uses the app, with no login.** Auth is out of scope for a take-home; it's listed under "Next steps."
2. **Data is fictional** and seeded on setup (about 20–30 patients across all four statuses).
3. **US addresses only.**
4. **One address per patient** **(decide; asked Finni)**.
5. **No hard delete** **(decide)**. "Churned" is the end of the patient lifecycle, and deleting health records is a compliance decision, not a UI button.
6. Any status can change to any other status. There are no enforced transitions **(decide)**.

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

**Security:** row level security (RLS) is enabled on `patients` with no public policies. Only the server, using the secret key (`src/lib/supabase/server.ts`, marked `server-only`), can read or write it.

**Why a structured address instead of one text field:** you can filter and sort by city or state later, it validates cleanly, and it's ready for real address APIs.

**Why the date of birth is a `date`, not a timestamp:** a birthday has no time zone. Storing a timestamp can shift it by a day.

---

## 5. API

| Method | Route | Purpose | Responses |
|---|---|---|---|
| `GET` | `/api/patients?status=ACTIVE&q=smith` | List, with optional status filter and name search | 200 |
| `POST` | `/api/patients` | Create | 201 · 400 with field errors |
| `GET` | `/api/patients/:id` | One patient | 200 · 404 |
| `PATCH` | `/api/patients/:id` | Update (including status changes) | 200 · 400 · 404 |

- Every request body is validated with the shared Zod schema. A failure returns `400` with `{ errors: { field: message } }`.
- Search (`q`) matches first, middle or last name, case-insensitive: `.or('first_name.ilike.%q%,middle_name.ilike.%q%,last_name.ilike.%q%')`. Strip `%`, `,`, `(` and `)` from `q` first, so user input can't inject extra filter terms.

---

## 6. UI / UX

### Pages
1. **Patient list** (`/`)
   - Table on desktop, cards on mobile. Columns: name, date of birth (with age), status, city/state.
   - **Search by name** + **filter by status** (all four statuses, plus "All"), with a count shown ("Showing 8 of 24").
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
| 1 | Scaffold Next.js + TS + Tailwind; create a Supabase project; `supabase/migrations/0001_patients.sql` (table, enum, trigger, RLS) + `supabase/seed.sql`; server client + generated types | The Supabase table editor shows the seeded patients |
| 2 | Shared Zod schema + tests | `npm test` passes (bad DOB, missing fields, bad zip) |
| 3 | API route handlers (list/filter/search, create, get, patch) | Hit with `curl`: 200 / 201 / 400 / 404 as expected |
| 4 | Patient list page: table, search, status filter, badges, empty/loading states | Manual: filter + search combinations |
| 5 | Add form + detail/edit page with inline validation | Create, edit, change status; invalid input shows field errors |
| 6 | Polish: mobile layout, a11y pass, error states | DevTools phone width; tab through the form |
| 7 | Deploy to Vercel (env vars set); README: live URL, setup, decisions, assumptions, trade-offs, next steps, **"How to add a field" checklist**; screenshots | The live URL works; a fresh clone runs with the documented commands |

## 9. Done checklist
- [ ] Deployed URL in the README works (the reviewer's main path)
- [ ] Local setup works on a clean machine: create a free Supabase project → run the migration and seed SQL in the SQL editor → copy `.env.example` to `.env.local` (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`) → `npm install` → `npm run dev`
- [ ] README Decisions records the trade-off: no zero-setup local run, in exchange for a real hosted Postgres; the live URL covers it
- [ ] No secrets committed (`.env.local` is gitignored; only `.env.example` is in the repo)
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test` all pass
- [ ] Every field in the prompt is captured, shown and editable
- [ ] Validation runs on both client and server
- [ ] Loading, empty and error states exist
- [ ] README explains **decisions, assumptions, trade-offs and next steps**
- [ ] Only fictional data in the repo
