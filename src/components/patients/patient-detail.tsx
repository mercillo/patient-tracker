"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, fetcher, patientUrl, updatePatient } from "@/lib/patients/api-client";
import { ageInYears, formatAge, formatDate, fullName } from "@/lib/patients/format";
import type { Patient } from "@/lib/patients/mapper";
import { PATIENT_STATUSES, STATUS_LABELS, type PatientStatus } from "@/lib/patients/schema";
import { PatientForm, toFormValues } from "./patient-form";
import { StatusBadge } from "./status-badge";

type Notice = { tone: "success" | "error"; message: string } | null;

export function PatientDetail({ id, justCreated }: { id: string; justCreated: boolean }) {
  const { data, error, mutate } = useSWR<{ patient: Patient }, ApiError>(patientUrl(id), fetcher);
  const [isEditing, setIsEditing] = useState(false);
  const [notice, setNotice] = useState<Notice>(justCreated ? { tone: "success", message: "Patient added." } : null);
  const [isSavingStatus, setIsSavingStatus] = useState(false);

  // Drop ?created=1 from the URL so a refresh doesn't show "Patient added" again.
  useEffect(() => {
    if (justCreated) window.history.replaceState(null, "", window.location.pathname);
  }, [justCreated]);

  if (error?.status === 404) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
        <h1 className="font-medium text-zinc-900">Patient not found</h1>
        <p className="mt-1 text-sm text-zinc-500">They may have been removed, or the link is wrong.</p>
        <Link href="/" className="mt-4 inline-block text-sm font-medium text-zinc-900 underline">
          Back to all patients
        </Link>
      </div>
    );
  }

  if (error && !data) {
    return (
      <Alert tone="error">
        {error.message}{" "}
        <button type="button" onClick={() => mutate()} className="font-medium underline">
          Try again
        </button>
      </Alert>
    );
  }

  if (!data) return <PatientDetailSkeleton />;

  const { patient } = data;

  // Quick status change: show the new status right away, undo it if saving fails.
  async function changeStatus(status: PatientStatus) {
    setNotice(null);
    setIsSavingStatus(true);
    try {
      await mutate(updatePatient(id, { status }).then((updated) => ({ patient: updated })), {
        optimisticData: { patient: { ...patient, status } },
        rollbackOnError: true,
        revalidate: false,
      });
      setNotice({ tone: "success", message: `Status changed to ${STATUS_LABELS[status]}.` });
    } catch (err) {
      setNotice({ tone: "error", message: err instanceof Error ? err.message : "Couldn't change the status." });
    } finally {
      setIsSavingStatus(false);
    }
  }

  return (
    <div className="space-y-6">
      {notice && (
        <Alert tone={notice.tone} onDismiss={() => setNotice(null)}>
          {notice.message}
        </Alert>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{fullName(patient)}</h1>
          <div className="mt-2">
            <StatusBadge status={patient.status} />
          </div>
        </div>
        {!isEditing && (
          <div className="flex items-end gap-3">
            <div>
              <label htmlFor="quick-status" className="block text-xs font-medium text-zinc-500">
                Change status
              </label>
              <Select
                id="quick-status"
                className="mt-1 w-44"
                value={patient.status}
                disabled={isSavingStatus}
                onChange={(event) => changeStatus(event.target.value as PatientStatus)}
              >
                {PATIENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              variant="secondary"
              onClick={() => {
                setNotice(null);
                setIsEditing(true);
              }}
            >
              Edit
            </Button>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6">
        {isEditing ? (
          <PatientForm
            defaultValues={toFormValues(patient)}
            submitLabel="Save changes"
            onCancel={() => setIsEditing(false)}
            onSubmit={async (values) => {
              const updated = await updatePatient(id, values);
              await mutate({ patient: updated }, { revalidate: false });
              setIsEditing(false);
              setNotice({ tone: "success", message: "Changes saved." });
            }}
          />
        ) : (
          <PatientDetails patient={patient} />
        )}
      </div>
    </div>
  );
}

function PatientDetails({ patient }: { patient: Patient }) {
  return (
    <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
      <Detail label="First name">{patient.firstName}</Detail>
      <Detail label="Middle name">{patient.middleName ?? <span className="text-zinc-400">—</span>}</Detail>
      <Detail label="Last name">{patient.lastName}</Detail>
      <Detail label="Date of birth">
        {formatDate(patient.dateOfBirth)}
        <span className="text-zinc-400"> · {formatAge(ageInYears(patient.dateOfBirth))}</span>
      </Detail>
      <Detail label="Address" className="sm:col-span-2">
        <address className="not-italic">
          {patient.street1}
          {patient.street2 && <>, {patient.street2}</>}
          <br />
          {patient.city}, {patient.state} {patient.zip}
        </address>
      </Detail>
      <Detail label="Added">{formatTimestamp(patient.createdAt)}</Detail>
      <Detail label="Last updated">{formatTimestamp(patient.updatedAt)}</Detail>
    </dl>
  );
}

function Detail({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium text-zinc-500">{label}</dt>
      <dd className="mt-1 text-sm text-zinc-900">{children}</dd>
    </div>
  );
}

// createdAt/updatedAt are real moments in time, so these use the viewer's time zone.
function formatTimestamp(iso: string) {
  return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

function PatientDetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <span className="sr-only">Loading patient…</span>
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <div className="grid gap-5 rounded-lg border border-zinc-200 bg-white p-6 sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-36" />
          </div>
        ))}
      </div>
    </div>
  );
}
