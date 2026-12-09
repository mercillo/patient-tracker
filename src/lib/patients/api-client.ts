import type { Patient } from "./mapper";
import type { PatientFormValues, PatientStatus, PatientUpdate } from "./schema";

// How the browser talks to our API. Components call these; they never build
// URLs or parse error bodies themselves.

export type PatientList = { patients: Patient[]; total: number };

// An API error with the per-field messages from a 400, so forms can show them.
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, headers: { "content-type": "application/json" } });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection.", 0);
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const errors: Record<string, string> = body?.errors ?? {};
    throw new ApiError(errors._form ?? "Something went wrong. Please try again.", response.status, errors);
  }
  return body as T;
}

// For SWR: useSWR(url, fetcher)
export const fetcher = <T>(url: string) => request<T>(url);

// "/api/patients?status=ACTIVE&q=smith", leaving out empty filters.
export function patientsUrl(filters: { status?: PatientStatus; q?: string }): string {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.q) params.set("q", filters.q);
  const query = params.toString();
  return query ? `/api/patients?${query}` : "/api/patients";
}

export const patientUrl = (id: string) => `/api/patients/${id}`;

export async function createPatient(values: PatientFormValues): Promise<Patient> {
  const { patient } = await request<{ patient: Patient }>("/api/patients", {
    method: "POST",
    body: JSON.stringify(values),
  });
  return patient;
}

export async function updatePatient(id: string, update: PatientUpdate): Promise<Patient> {
  const { patient } = await request<{ patient: Patient }>(patientUrl(id), {
    method: "PATCH",
    body: JSON.stringify(update),
  });
  return patient;
}
