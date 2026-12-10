import type { Database } from "@/lib/database.types";
import type { PatientInput, PatientStatus, PatientUpdate } from "./schema";

// Database rows use snake_case; the API and UI use camelCase.
// This file is the only place that knows both, so DB naming never leaks out.

type PatientRow = Database["public"]["Tables"]["patients"]["Row"];
// Every column except the ones the database fills in. Required<> makes a
// forgotten column a type error, even an optional one.
type PatientInsertRow = Required<
  Omit<Database["public"]["Tables"]["patients"]["Insert"], "id" | "created_at" | "updated_at">
>;
type PatientUpdateRow = Database["public"]["Tables"]["patients"]["Update"];

// A patient as the API returns it.
export type Patient = {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  dateOfBirth: string; // YYYY-MM-DD
  status: PatientStatus;
  street1: string;
  street2: string | null;
  city: string;
  state: string;
  zip: string;
  createdAt: string;
  updatedAt: string;
};

export function toPatient(row: PatientRow): Patient {
  return {
    id: row.id,
    firstName: row.first_name,
    middleName: row.middle_name,
    lastName: row.last_name,
    dateOfBirth: row.date_of_birth,
    status: row.status,
    street1: row.street1,
    street2: row.street2,
    city: row.city,
    state: row.state,
    zip: row.zip,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toInsertRow(input: PatientInput): PatientInsertRow {
  return {
    first_name: input.firstName,
    middle_name: input.middleName,
    last_name: input.lastName,
    date_of_birth: input.dateOfBirth,
    status: input.status,
    street1: input.street1,
    street2: input.street2,
    city: input.city,
    state: input.state,
    zip: input.zip,
  };
}

// Only copies fields that are present, so a PATCH leaves the others untouched.
// (null is present: it means "clear this value".)
export function toUpdateRow(update: PatientUpdate): PatientUpdateRow {
  const row: PatientUpdateRow = {};
  if (update.firstName !== undefined) row.first_name = update.firstName;
  if (update.middleName !== undefined) row.middle_name = update.middleName;
  if (update.lastName !== undefined) row.last_name = update.lastName;
  if (update.dateOfBirth !== undefined) row.date_of_birth = update.dateOfBirth;
  if (update.status !== undefined) row.status = update.status;
  if (update.street1 !== undefined) row.street1 = update.street1;
  if (update.street2 !== undefined) row.street2 = update.street2;
  if (update.city !== undefined) row.city = update.city;
  if (update.state !== undefined) row.state = update.state;
  if (update.zip !== undefined) row.zip = update.zip;
  return row;
}
