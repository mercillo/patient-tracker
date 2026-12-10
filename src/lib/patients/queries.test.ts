import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPatient, getPatient, listPatients, updatePatient } from "./queries";

// Runs the real queries and the real Supabase client, with fetch replaced, so
// these check the requests we send to Supabase without needing a database.

vi.mock("server-only", () => ({})); // it throws outside a Next.js server build

const ID = "8f14e45f-ceea-4f6a-9f1b-2a3c4d5e6f70";

const row = {
  id: ID,
  first_name: "Avery",
  middle_name: null,
  last_name: "Whitlock",
  date_of_birth: "2019-03-14",
  status: "ACTIVE",
  street1: "418 Larkspur Ln",
  street2: null,
  city: "Austin",
  state: "TX",
  zip: "78704",
  created_at: "2026-12-01T00:00:00+00:00",
  updated_at: "2026-12-01T00:00:00+00:00",
};

const fetchMock = vi.fn<typeof fetch>();

// Supabase looks up fetch when the client is created, and the client is reused
// between tests, so install one mock for the whole file.
vi.stubGlobal("fetch", fetchMock);

const json = (body: unknown, init?: ResponseInit) =>
  new Response(JSON.stringify(body), { headers: { "content-type": "application/json" }, ...init });

// The URL, method and body of the nth request.
function sent(index = 0) {
  const [url, init] = fetchMock.mock.calls[index];
  return {
    params: new URL(String(url)).searchParams,
    method: init?.method,
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  };
}

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "http://supabase.test");
  vi.stubEnv("SUPABASE_SECRET_KEY", "test-key");
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllEnvs();
});

describe("listPatients", () => {
  beforeEach(() => {
    // The list is a GET; the total count is a HEAD with the count in a header.
    fetchMock.mockImplementation(async (_url, init) =>
      init?.method === "HEAD" ? new Response(null, { headers: { "content-range": "*/24" } }) : json([row]),
    );
  });

  it("filters by status, requires every search word, and sorts by name", async () => {
    const result = await listPatients({ status: "ACTIVE", q: "avery whit" });

    const list = fetchMock.mock.calls.findIndex(([, init]) => init?.method === "GET");
    const { params } = sent(list);
    expect(params.get("status")).toBe("eq.ACTIVE");
    expect(params.getAll("or")).toEqual([
      "(first_name.ilike.%avery%,middle_name.ilike.%avery%,last_name.ilike.%avery%)",
      "(first_name.ilike.%whit%,middle_name.ilike.%whit%,last_name.ilike.%whit%)",
    ]);
    expect(params.get("order")).toBe("last_name.asc,first_name.asc");

    expect(result.total).toBe(24);
    expect(result.patients[0].firstName).toBe("Avery");
  });

  it("doesn't apply the filters to the total", async () => {
    await listPatients({ status: "ACTIVE", q: "avery" });
    const count = fetchMock.mock.calls.findIndex(([, init]) => init?.method === "HEAD");
    expect(sent(count).params.has("status")).toBe(false);
    expect(sent(count).params.has("or")).toBe(false);
  });
});

describe("single patients", () => {
  it("returns null when the patient doesn't exist", async () => {
    fetchMock.mockImplementation(async () => json([]));
    expect(await getPatient(ID)).toBeNull();
    expect(await updatePatient(ID, { status: "CHURNED" })).toBeNull();
  });

  it("updates one patient, sending only the changed columns", async () => {
    fetchMock.mockImplementation(async () => json([{ ...row, status: "CHURNED" }]));
    const updated = await updatePatient(ID, { status: "CHURNED" });

    expect(sent()).toMatchObject({ method: "PATCH", body: { status: "CHURNED" } });
    expect(sent().params.get("id")).toBe(`eq.${ID}`);
    expect(updated?.status).toBe("CHURNED");
  });

  it("creates a patient using the database's column names", async () => {
    fetchMock.mockImplementation(async () => json(row, { status: 201 }));
    await createPatient({
      firstName: "Avery",
      middleName: null,
      lastName: "Whitlock",
      dateOfBirth: "2019-03-14",
      status: "ACTIVE",
      street1: "418 Larkspur Ln",
      street2: null,
      city: "Austin",
      state: "TX",
      zip: "78704",
    });
    expect(sent()).toMatchObject({ method: "POST", body: { first_name: "Avery", date_of_birth: "2019-03-14" } });
  });

  it("throws when Supabase returns an error", async () => {
    fetchMock.mockImplementation(async () => json({ message: "permission denied" }, { status: 403 }));
    await expect(getPatient(ID)).rejects.toThrow("Failed to get patient: permission denied");
  });
});
