import { Suspense } from "react";
import { PatientList } from "@/components/patients/patient-list";
import { PatientTableSkeleton } from "@/components/patients/patient-table";
import { ButtonLink } from "@/components/ui/button";

// "/" — the patient list. The header renders on the server; the list is a
// client component because it reads the URL's filters (hence the Suspense).
export default function PatientsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Patients</h1>
          <p className="text-sm text-zinc-500">Everyone you&apos;re tracking, from first inquiry onward.</p>
        </div>
        <ButtonLink href="/patients/new">Add patient</ButtonLink>
      </div>

      <Suspense fallback={<PatientTableSkeleton />}>
        <PatientList />
      </Suspense>
    </div>
  );
}
