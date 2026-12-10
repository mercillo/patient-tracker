# Patient Tracker

A small full-stack app for a healthcare provider to add, find and update patients. Built for the Finni Health take-home.

**Live app:** https://patient-tracker-sigma-five.vercel.app

All patient data is fictional. The live app has no login, so please don't enter real information.

## What it does

- **Patient list:** search by name, filter by status, and see how many patients match. Filters are kept in the URL, so a filtered view can be bookmarked or shared.
- **Add a patient:** errors appear next to each field, and the API applies the same rules again.
- **View and edit a patient:** all details on one page, with a quick status change that doesn't need the full edit form.
- **Every state is covered:** loading, empty, no matches, not found, and errors with a retry.

## Run it locally

You need Node 22.12+ (or 24) and a free [Supabase](https://supabase.com) project.

1. **Create the database.** In the Supabase SQL editor, run these files in order:
   1. `supabase/migrations/0001_patients.sql` creates the table, its rules and indexes.
   2. `supabase/migrations/0002_patients_grants.sql` lets the server read and write the table.
   3. `supabase/seed.sql` loads 24 fictional patients. **It empties the table first**, so you can re-run it to reset the data.
2. **Add your keys.** Copy `.env.example` to `.env.local`, then fill in `SUPABASE_URL` and `SUPABASE_SECRET_KEY` from your Supabase project settings.
3. **Start the app.**

   ```bash
   npm install
   npm run dev
   ```

   Open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm test` | Runs the unit and API tests (no database needed) |
| `npm run typecheck` | Checks types |
| `npm run lint` | Runs ESLint |
| `npm run build` | Makes a production build |

## How it works

```
Browser  →  Next.js API routes  →  Supabase (Postgres)
```

The browser only calls this app's own API. The Supabase key stays on the server.

| Method | Route | Purpose | Responses |
|---|---|---|---|
| `GET` | `/api/patients?status=ACTIVE&q=smith` | List, with optional filter and search | 200, 400 |
| `POST` | `/api/patients` | Create | 201, 400 |
| `GET` | `/api/patients/:id` | Get one | 200, 404 |
| `PATCH` | `/api/patients/:id` | Update some or all fields | 200, 400, 404 |

A `400` returns `{ "errors": { "zip": "Use 12345 or 12345-6789" } }`, and the form shows each message next to its field.

```
src/
  app/                  pages and API routes
  components/
    ui/                 Button, Input, Select, Field, Alert, Skeleton
    patients/           list, table, form, detail, status badge
  lib/
    patients/
      schema.ts         validation rules, shared by the form and the API
      mapper.ts         converts between database rows and API objects
      queries.ts        all database access
      api-client.ts     the fetch calls the UI makes
      format.ts         names, dates and ages for display
    supabase/server.ts  the server-only database client
supabase/               SQL migrations and seed data
```

## Key choices

- **App:** Next.js and TypeScript, for both the frontend and the API
- **Database:** Supabase (Postgres), accessed only from the server
- **Validation:** Zod, with the same rules in the form and the API
- **Forms and data loading:** React Hook Form and SWR
- **Styling:** Tailwind, with hand-written components
- **Tests:** Vitest
- **Hosting:** Vercel

## Assumptions

1. One provider uses the app, so there is no login.
2. Addresses are in the US, and each patient has one.
3. Middle name is optional. All other name, birth date and address fields are required, except apartment or suite.
4. New patients start as Inquiry. Any status can change to any other, because people do come back after churning.
5. Patients can't be deleted. Churned marks the end of the relationship, and deleting health records should be a policy decision, not a button.

## What I'd do next

1. **Login and per-provider data**, using Supabase Auth and row level security policies. This comes first: the app shouldn't hold real patient data without it.
2. **An audit log** of who changed what, and when.
3. **A HIPAA review**, including signed agreements with the hosting providers.
4. **Pagination**, once the list is too long to load at once.
5. **More patient details:** guardians, phone and email, several addresses, and status history.
6. **Browser tests** for the add and edit flows. Today's tests cover validation, data mapping, search, formatting, database queries, the API routes and the patient list.

## How to add a field

This example adds an optional `phone`. Each step is one file.

1. **Database:** add `supabase/migrations/0003_patient_phone.sql` and run it in the Supabase SQL editor.

   ```sql
   alter table public.patients add column phone text;
   ```

   Keep the column nullable, since existing patients have no value for it. To make it required, fill in existing rows first.
2. **Database types** (`src/lib/database.types.ts`): add it to `Row`, `Insert` and `Update`.
3. **Validation** (`src/lib/patients/schema.ts`): add it to `patientFields`. The form and API both pick it up.

   ```ts
   phone: optionalText("Phone", 20),
   ```
4. **Mapping** (`src/lib/patients/mapper.ts`): add it in **four** places: the `Patient` type, `toPatient`, `toInsertRow` and `toUpdateRow`.
5. **Form** (`src/components/patients/patient-form.tsx`): add it in **two** places: a `<Field>` in the form, and `toFormValues` at the bottom of the file.

   ```tsx
   <Field label="Phone" htmlFor="phone" error={errors.phone?.message} optional>
     <Input type="tel" autoComplete="off" {...control("phone")} />
   </Field>
   ```
6. **Detail page** (`src/components/patients/patient-detail.tsx`): add a `<Detail>` row.
7. **List** (optional, `src/components/patients/patient-table.tsx`): add a column, and a line on the mobile card.
8. **Tests:** run `npm run typecheck`. It points to the sample patients in the test files that need the new field. Then run `npm test`.

The API routes and `queries.ts` don't change.

**If you miss a step:** `npm run typecheck` catches a field missing from `toPatient`, `toInsertRow` or `toFormValues`, and `npm test` catches one missing from `toUpdateRow`. Nothing catches a forgotten form input or detail row, so check both pages in the browser.
