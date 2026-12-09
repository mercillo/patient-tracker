import { z } from "zod";
import { US_STATE_CODES } from "./us-states";

// ---------------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------------

export const PATIENT_STATUSES = ["INQUIRY", "ONBOARDING", "ACTIVE", "CHURNED"] as const;
export const patientStatusSchema = z.enum(PATIENT_STATUSES);
export type PatientStatus = z.infer<typeof patientStatusSchema>;

export const STATUS_LABELS: Record<PatientStatus, string> = {
  INQUIRY: "Inquiry",
  ONBOARDING: "Onboarding",
  ACTIVE: "Active",
  CHURNED: "Churned",
};

// ---------------------------------------------------------------------------
// Field helpers
// ---------------------------------------------------------------------------

// Required text: trimmed, so "   " counts as empty.
const requiredText = (label: string, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`);

// Optional text. A blank form field arrives as "", so "" (or spaces) becomes null.
// null (not undefined) matters: on an edit, null is what clears the value in the DB.
const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer`)
    .nullish()
    .transform((value) => (value ? value : null));

// Today's date as YYYY-MM-DD in the runtime's local time zone.
// "en-CA" formats dates as YYYY-MM-DD.
export function todayISO(now: Date = new Date()): string {
  return now.toLocaleDateString("en-CA");
}

// Dates are compared as YYYY-MM-DD strings, which sort correctly as text.
// That avoids `new Date("2020-01-01")`, which is midnight UTC and can shift a day.
const dateOfBirthSchema = z
  .string({ error: "Date of birth is required" })
  .min(1, "Date of birth is required")
  .pipe(z.iso.date({ error: "Enter a valid date" }))
  .refine((dob) => dob <= todayISO(), "Date of birth can't be in the future")
  .refine((dob) => {
    const today = todayISO();
    const oldest = `${Number(today.slice(0, 4)) - 120}${today.slice(4)}`;
    return dob >= oldest;
  }, "Date of birth can't be more than 120 years ago");

// ---------------------------------------------------------------------------
// Patient
// ---------------------------------------------------------------------------

// Every patient field and its rules. To add a field, start here.
const patientFields = {
  firstName: requiredText("First name", 50),
  middleName: optionalText("Middle name", 50),
  lastName: requiredText("Last name", 50),
  dateOfBirth: dateOfBirthSchema,
  status: patientStatusSchema,
  street1: requiredText("Street address", 100),
  street2: optionalText("Apt / suite", 100),
  city: requiredText("City", 60),
  state: z.enum(US_STATE_CODES, { error: "Choose a state" }),
  zip: z
    .string({ error: "ZIP code is required" })
    .trim()
    .min(1, "ZIP code is required")
    .regex(/^\d{5}(-\d{4})?$/, "Use 12345 or 12345-6789"),
};

// Create (POST, and the "Add patient" form). The one source of truth for a
// valid new patient, used in the browser and on the server.
export const patientSchema = z.object({
  ...patientFields,
  status: patientStatusSchema.default("INQUIRY"),
});

// Update (PATCH): every field optional, so a quick status change can send
// { status } alone. Built from patientFields, not patientSchema.partial(),
// because .partial() keeps the status default and would silently reset
// status to INQUIRY on any edit that doesn't include it.
export const patientUpdateSchema = z
  .object(patientFields)
  .partial()
  .refine((update) => Object.keys(update).length > 0, "Nothing to update");

// List filters from the query string: GET /api/patients?status=ACTIVE&q=smith
// Omitting status means "all statuses".
export const patientListQuerySchema = z.object({
  status: patientStatusSchema.optional(),
  q: z.string().trim().max(100, "Search must be 100 characters or fewer").optional(),
});
export type PatientListQuery = z.output<typeof patientListQuerySchema>;

// What the form holds (before parsing) vs. what the API receives (after parsing).
export type PatientFormValues = z.input<typeof patientSchema>;
export type PatientInput = z.output<typeof patientSchema>;
export type PatientUpdate = z.output<typeof patientUpdateSchema>;

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

// Turns a ZodError into the API's 400 body shape: { field: "first message" }.
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path.join(".") || "_form";
    errors[field] ??= issue.message;
  }
  return errors;
}
