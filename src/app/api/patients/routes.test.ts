import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Patient } from "@/lib/patients/mapper";

// Replace the database layer: these tests cover HTTP behavior (status codes,
// validation, response shape), not Supabase. queries.ts is never loaded.
vi.mock("@/lib/patients/queries", () => ({
  listPatients: vi.fn(),
  getPatient: vi.fn(),
  createPatient: vi.fn(),
  updatePatient: vi.fn(),
}));

import { createPatient, getPatient, listPatients, updatePatient } from "@/lib/patients/queries";
import { GET as getOne, PATCH } from "./[id]/route";
import { GET as getList, POST } from "./route";

const ID = "8f14e45f-ceea-4f6a-9f1b-2a3c4d5e6f70";

const patient: Patient = {
  id: ID,
  firstName: "Avery",
  middleName: null,
  lastName: "Whitlock",
  dateOfBirth: "2019-03-14",
  status: "INQUIRY",
  street1: "418 Larkspur Ln",
  street2: null,
  city: "Austin",
  state: "TX",
  zip: "78704",
  createdAt: "2026-12-01T00:00:00+00:00",
  updatedAt: "2026-12-01T00:00:00+00:00",
};

const newPatientBody = {
  firstName: "Avery",
  lastName: "Whitlock",
  dateOfBirth: "2019-03-14",
  street1: "418 Larkspur Ln",
  city: "Austin",
  state: "TX",
  zip: "78704",
};

function request(path: string, init?: { method?: string; body?: unknown }) {
  return new NextRequest(`http://localhost${path}`, {
    method: init?.method ?? "GET",
    body: init?.body === undefined ? undefined : typeof init.body === "string" ? init.body : JSON.stringify(init.body),
    headers: { "content-type": "application/json" },
  });
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {}); // serverError logs; keep test output clean
});
afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("GET /api/patients", () => {
  it("returns the list and passes validated filters through", async () => {
    vi.mocked(listPatients).mockResolvedValue({ patients: [patient], total: 24 });

    const res = await getList(request("/api/patients?status=ACTIVE&q=%20smith%20"));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ patients: [patient], total: 24 });
    expect(listPatients).toHaveBeenCalledWith({ status: "ACTIVE", q: "smith" });
  });

  it("treats empty filters as no filter", async () => {
    vi.mocked(listPatients).mockResolvedValue({ patients: [], total: 0 });
    await getList(request("/api/patients?status=&q="));
    expect(listPatients).toHaveBeenCalledWith({});
  });

  it("returns 400 for an unknown status", async () => {
    const res = await getList(request("/api/patients?status=PENDING"));
    expect(res.status).toBe(400);
    expect((await res.json()).errors.status).toBeDefined();
    expect(listPatients).not.toHaveBeenCalled();
  });

  it("returns 500 without leaking details when the database fails", async () => {
    vi.mocked(listPatients).mockRejectedValue(new Error("connection refused at 10.0.0.1"));
    const res = await getList(request("/api/patients"));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("10.0.0.1");
  });
});

describe("POST /api/patients", () => {
  it("creates a patient, defaulting status to INQUIRY → 201", async () => {
    vi.mocked(createPatient).mockResolvedValue(patient);

    const res = await POST(request("/api/patients", { method: "POST", body: newPatientBody }));

    expect(res.status).toBe(201);
    expect(res.headers.get("Location")).toBe(`/api/patients/${ID}`);
    expect(await res.json()).toEqual({ patient });
    expect(createPatient).toHaveBeenCalledWith(
      expect.objectContaining({ status: "INQUIRY", middleName: null, street2: null }),
    );
  });

  it("returns 400 with field errors and doesn't touch the database", async () => {
    const res = await POST(request("/api/patients", { method: "POST", body: { ...newPatientBody, zip: "123", firstName: "" } }));

    expect(res.status).toBe(400);
    const { errors } = await res.json();
    expect(errors).toEqual({ firstName: "First name is required", zip: "Use 12345 or 12345-6789" });
    expect(createPatient).not.toHaveBeenCalled();
  });

  it("returns 400 for a body that isn't JSON", async () => {
    const res = await POST(request("/api/patients", { method: "POST", body: "not json" }));
    expect(res.status).toBe(400);
    expect((await res.json()).errors._form).toMatch(/valid JSON/);
  });
});

describe("GET /api/patients/:id", () => {
  it("returns the patient", async () => {
    vi.mocked(getPatient).mockResolvedValue(patient);
    const res = await getOne(request(`/api/patients/${ID}`), ctx(ID));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ patient });
  });

  it("returns 404 when it doesn't exist", async () => {
    vi.mocked(getPatient).mockResolvedValue(null);
    const res = await getOne(request(`/api/patients/${ID}`), ctx(ID));
    expect(res.status).toBe(404);
  });

  it("returns 404 for an id that isn't a UUID, without a database call", async () => {
    const res = await getOne(request("/api/patients/123"), ctx("123"));
    expect(res.status).toBe(404);
    expect(getPatient).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/patients/:id", () => {
  it("updates only the fields sent", async () => {
    vi.mocked(updatePatient).mockResolvedValue({ ...patient, status: "ACTIVE" });

    const res = await PATCH(request(`/api/patients/${ID}`, { method: "PATCH", body: { status: "ACTIVE" } }), ctx(ID));

    expect(res.status).toBe(200);
    expect((await res.json()).patient.status).toBe("ACTIVE");
    expect(updatePatient).toHaveBeenCalledWith(ID, { status: "ACTIVE" });
  });

  it("returns 400 for invalid fields and for an empty update", async () => {
    const bad = await PATCH(request(`/api/patients/${ID}`, { method: "PATCH", body: { dateOfBirth: "2999-01-01" } }), ctx(ID));
    expect(bad.status).toBe(400);
    expect((await bad.json()).errors.dateOfBirth).toMatch(/future/);

    const empty = await PATCH(request(`/api/patients/${ID}`, { method: "PATCH", body: {} }), ctx(ID));
    expect(empty.status).toBe(400);
    expect(updatePatient).not.toHaveBeenCalled();
  });

  it("returns 404 when the patient doesn't exist", async () => {
    vi.mocked(updatePatient).mockResolvedValue(null);
    const res = await PATCH(request(`/api/patients/${ID}`, { method: "PATCH", body: { status: "ACTIVE" } }), ctx(ID));
    expect(res.status).toBe(404);
  });
});
