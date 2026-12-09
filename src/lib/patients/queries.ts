import "server-only";

import { getSupabase } from "@/lib/supabase/server";
import { toInsertRow, toPatient, toUpdateRow, type Patient } from "./mapper";
import type { PatientInput, PatientListQuery, PatientUpdate } from "./schema";
import { nameMatchFilter, searchTerms } from "./search";

// All database access for patients. Route handlers call these; nothing else
// talks to Supabase. Inputs are already validated by the Zod schemas.

// supabase-js returns errors instead of throwing; turn them into real Errors.
function fail(action: string, error: { message: string }): never {
  throw new Error(`Failed to ${action}: ${error.message}`, { cause: error });
}

export async function listPatients(filters: PatientListQuery): Promise<{ patients: Patient[]; total: number }> {
  const db = getSupabase();

  let query = db.from("patients").select("*").order("last_name").order("first_name");
  if (filters.status) query = query.eq("status", filters.status);
  // Each .or() is ANDed with the others: every term must match some name.
  for (const term of searchTerms(filters.q)) query = query.or(nameMatchFilter(term));

  // `total` counts all patients, ignoring filters, for "Showing 8 of 24".
  const [list, all] = await Promise.all([
    query,
    db.from("patients").select("*", { count: "exact", head: true }),
  ]);
  if (list.error) fail("list patients", list.error);
  if (all.error) fail("count patients", all.error);

  return { patients: list.data.map(toPatient), total: all.count ?? 0 };
}

export async function getPatient(id: string): Promise<Patient | null> {
  const { data, error } = await getSupabase().from("patients").select("*").eq("id", id).maybeSingle();
  if (error) fail("get patient", error);
  return data ? toPatient(data) : null;
}

export async function createPatient(input: PatientInput): Promise<Patient> {
  const { data, error } = await getSupabase().from("patients").insert(toInsertRow(input)).select().single();
  if (error) fail("create patient", error);
  return toPatient(data);
}

// Returns null when no patient has this id.
export async function updatePatient(id: string, update: PatientUpdate): Promise<Patient | null> {
  const { data, error } = await getSupabase()
    .from("patients")
    .update(toUpdateRow(update))
    .eq("id", id)
    .select()
    .maybeSingle();
  if (error) fail("update patient", error);
  return data ? toPatient(data) : null;
}
