// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SWRConfig } from "swr";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Patient } from "@/lib/patients/mapper";
import { PatientList } from "./patient-list";

// Next.js isn't running here, so read the filters straight from the test URL.
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const patient: Patient = {
  id: "8f14e45f-ceea-4f6a-9f1b-2a3c4d5e6f70",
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
  createdAt: "2026-12-01T00:00:00+00:00",
  updatedAt: "2026-12-01T00:00:00+00:00",
};

const fetchMock = vi.fn<typeof fetch>();

// A fresh SWR cache per test, so results don't leak between them.
const page = () => (
  <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
    <PatientList />
  </SWRConfig>
);

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockImplementation(async () => Response.json({ patients: [patient], total: 24 }));
});
afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

it("shows an error, not the previous patients, when a filter request fails", async () => {
  const { rerender } = render(page());
  await screen.findAllByText("Avery Whitlock");

  fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
  fireEvent.change(screen.getByLabelText("Filter by status"), { target: { value: "CHURNED" } });
  rerender(page());

  await screen.findByText("Couldn't load patients");
  expect(screen.queryByText("Avery Whitlock")).toBeNull();
  expect(screen.queryByText(/Showing/)).toBeNull();
});

it("clears the search box when the URL is reset from outside the list", async () => {
  window.history.replaceState(null, "", "/?q=avery");
  const { rerender } = render(page());
  const search = screen.getByLabelText<HTMLInputElement>("Search patients by name");
  expect(search.value).toBe("avery");

  window.history.replaceState(null, "", "/"); // what clicking the header link does
  rerender(page());

  expect(search.value).toBe("");
  await screen.findByText("24 patients");
});
