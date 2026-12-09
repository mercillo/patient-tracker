-- Table privileges for the Supabase API roles.
-- Newer Supabase projects don't auto-grant access to tables created in SQL,
-- so the server's role (service_role, used by the secret key) needs explicit grants.

-- The server can read, create and update patients. No DELETE: there's no hard
-- delete in this app (Churned ends the lifecycle), and the database enforces that too.
grant select, insert, update on table public.patients to service_role;

-- The browser-facing roles get nothing. RLS already blocks them; this makes it explicit.
revoke all on table public.patients from anon, authenticated;
