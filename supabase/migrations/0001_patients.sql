-- Patients table for the Patient Tracker.
-- Run once in the Supabase SQL editor (or `supabase db push` with the CLI).

create type public.patient_status as enum ('INQUIRY', 'ONBOARDING', 'ACTIVE', 'CHURNED');

create table public.patients (
  id            uuid primary key default gen_random_uuid(),

  first_name    text not null check (char_length(first_name) between 1 and 50),
  middle_name   text          check (middle_name is null or char_length(middle_name) between 1 and 50),
  last_name     text not null check (char_length(last_name) between 1 and 50),

  -- A birthday has no time zone, so this is a plain date, not a timestamp.
  -- "Not in the future / not over 120 years ago" is enforced by the Zod schema,
  -- because CHECK constraints shouldn't depend on the current date.
  date_of_birth date not null,

  status        public.patient_status not null default 'INQUIRY',

  street1       text not null check (char_length(street1) between 1 and 100),
  street2       text          check (street2 is null or char_length(street2) between 1 and 100),
  city          text not null check (char_length(city) between 1 and 60),
  state         text not null check (state ~ '^[A-Z]{2}$'),
  zip           text not null check (zip ~ '^\d{5}(-\d{4})?$'),  -- text so leading zeros survive

  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- The list page filters by status and sorts by name.
create index patients_status_idx on public.patients (status);
create index patients_name_idx   on public.patients (last_name, first_name);

-- Keep updated_at current on every update.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger patients_set_updated_at
before update on public.patients
for each row execute function public.set_updated_at();

-- Row level security on, with no policies: the public (anon) key can't read or
-- write anything. Only the Next.js server, using the secret key, can.
alter table public.patients enable row level security;
