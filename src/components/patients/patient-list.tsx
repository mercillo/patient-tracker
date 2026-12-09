"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { fetcher, patientsUrl, type PatientList as PatientListData } from "@/lib/patients/api-client";
import { PATIENT_STATUSES, STATUS_LABELS, patientStatusSchema } from "@/lib/patients/schema";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { PatientTable, PatientTableSkeleton } from "./patient-table";

// The patient list page's interactive part: search + status filter, then the
// results in one of five states (loading, error, no patients, no matches, list).
//
// Filters live in the URL (?status=ACTIVE&q=smith), so a refresh or coming
// back from a patient's page keeps them.

export function PatientList() {
  const searchParams = useSearchParams();
  const parsedStatus = patientStatusSchema.safeParse(searchParams.get("status"));
  const status = parsedStatus.success ? parsedStatus.data : undefined;

  // The input updates instantly; the request waits until typing pauses.
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const q = search.trim() === "" ? "" : debouncedSearch; // clearing applies immediately

  // SWR fetches when the URL changes, keeps the previous results on screen
  // while new ones load, and ignores responses that arrive out of order.
  const { data, error, isLoading, mutate } = useSWR<PatientListData>(patientsUrl({ status, q }), fetcher, {
    keepPreviousData: true,
  });

  const isFiltered = Boolean(status || q);

  function updateUrl(next: { status?: string; q?: string }) {
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const query = params.toString();
    // replaceState (not router.replace): updates the URL without a server round trip
    // or a new history entry per keystroke. Next.js keeps useSearchParams in sync.
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }

  function clearFilters() {
    setSearch("");
    updateUrl({ status: "", q: "" });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="patient-search" className="sr-only">
            Search patients by name
          </label>
          <Input
            id="patient-search"
            type="search"
            placeholder="Search by name"
            autoComplete="off"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              updateUrl({ q: event.target.value.trim() });
            }}
          />
        </div>
        <div className="sm:w-48">
          <label htmlFor="status-filter" className="sr-only">
            Filter by status
          </label>
          <Select
            id="status-filter"
            value={status ?? ""}
            onChange={(event) => updateUrl({ status: event.target.value })}
          >
            <option value="">All statuses</option>
            {PATIENT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Announced to screen readers when the results change. */}
      <p aria-live="polite" className="min-h-5 text-sm text-zinc-500">
        {data && (isFiltered ? `Showing ${data.patients.length} of ${data.total} patients` : `${data.total} patients`)}
      </p>

      <Results
        data={data}
        error={error}
        isRefreshing={isLoading && Boolean(data)}
        isFiltered={isFiltered}
        onRetry={() => mutate()}
        onClearFilters={clearFilters}
      />
    </div>
  );
}

function Results({
  data,
  error,
  isRefreshing,
  isFiltered,
  onRetry,
  onClearFilters,
}: {
  data: PatientListData | undefined;
  error: Error | undefined;
  isRefreshing: boolean;
  isFiltered: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
}) {
  if (error && !data) {
    return (
      <EmptyState title="Couldn't load patients" body={error.message}>
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      </EmptyState>
    );
  }

  if (!data) return <PatientTableSkeleton />;

  if (data.total === 0) {
    return (
      <EmptyState title="No patients yet" body="Add your first patient to start tracking their status.">
        <ButtonLink href="/patients/new">Add patient</ButtonLink>
      </EmptyState>
    );
  }

  if (data.patients.length === 0) {
    return (
      <EmptyState title="No patients match" body="Try a different name or status.">
        {isFiltered && (
          <Button variant="secondary" onClick={onClearFilters}>
            Clear filters
          </Button>
        )}
      </EmptyState>
    );
  }

  return (
    <div aria-busy={isRefreshing} className={isRefreshing ? "opacity-60 transition-opacity" : "transition-opacity"}>
      <PatientTable patients={data.patients} />
    </div>
  );
}

function EmptyState({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
      <h2 className="font-medium text-zinc-900">{title}</h2>
      <p className="mt-1 text-sm text-zinc-500">{body}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
