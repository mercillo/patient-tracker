import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

// Server-only Supabase client. It uses the secret key, which bypasses row level
// security, so it must never reach the browser. The `server-only` import above
// makes the build fail if a client component imports this file.

let client: SupabaseClient<Database> | undefined;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}. Copy .env.example to .env.local and fill it in.`);
  }
  return value;
}

// Created lazily, so `next build` doesn't need the env vars until a request runs.
export function getSupabase(): SupabaseClient<Database> {
  client ??= createClient<Database>(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
