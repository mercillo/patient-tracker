import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { ageInYears, formatAge, formatDate, fullName } from "@/lib/patients/format";
import type { Patient } from "@/lib/patients/mapper";
import { StatusBadge } from "./status-badge";

// The patient list: a table on desktop (md and up), stacked cards on phones.
// The name is a real link (keyboard users tab to it); on desktop the link
// stretches over its row, so clicking anywhere on the row opens the patient.

export function PatientTable({ patients }: { patients: Patient[] }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-lg border border-zinc-200 bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-500">
            <tr>
              <th scope="col" className="px-4 py-2.5">Name</th>
              <th scope="col" className="px-4 py-2.5">Date of birth</th>
              <th scope="col" className="px-4 py-2.5">Status</th>
              <th scope="col" className="px-4 py-2.5">Location</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {patients.map((patient) => (
              <tr key={patient.id} className="relative hover:bg-zinc-50 focus-within:bg-zinc-50">
                <td className="px-4 py-3 font-medium text-zinc-900">
                  <Link
                    href={`/patients/${patient.id}`}
                    className="after:absolute after:inset-0 focus-visible:outline-none"
                  >
                    {fullName(patient)}
                  </Link>
                </td>
                <td className="px-4 py-3 text-zinc-700">
                  {formatDate(patient.dateOfBirth)}
                  <span className="ml-1.5 text-zinc-400">· {formatAge(ageInYears(patient.dateOfBirth))}</span>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={patient.status} />
                </td>
                <td className="px-4 py-3 text-zinc-700">
                  {patient.city}, {patient.state}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-2 md:hidden">
        {patients.map((patient) => (
          <li key={patient.id}>
            <Link
              href={`/patients/${patient.id}`}
              className="block rounded-lg border border-zinc-200 bg-white p-4 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-zinc-900"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="font-medium text-zinc-900">{fullName(patient)}</span>
                <StatusBadge status={patient.status} />
              </div>
              <p className="mt-1 text-sm text-zinc-600">
                {formatDate(patient.dateOfBirth)} · {formatAge(ageInYears(patient.dateOfBirth))}
              </p>
              <p className="text-sm text-zinc-600">
                {patient.city}, {patient.state}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

// Shown while the first page of results loads.
export function PatientTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white" aria-busy="true">
      <span className="sr-only">Loading patients…</span>
      <div className="hidden border-b border-zinc-200 bg-zinc-50 px-4 py-3 md:block">
        <Skeleton className="h-3 w-24" />
      </div>
      <ul className="divide-y divide-zinc-100">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="flex flex-col gap-2 px-4 py-3.5 md:grid md:grid-cols-4 md:items-center md:gap-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-4 w-28" />
          </li>
        ))}
      </ul>
    </div>
  );
}
