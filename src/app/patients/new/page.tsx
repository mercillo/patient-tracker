import type { Metadata } from "next";
import Link from "next/link";
import { NewPatientForm } from "@/components/patients/new-patient-form";

export const metadata: Metadata = { title: "Add patient · Patient Tracker" };

// "/patients/new"
export default function NewPatientPage() {
  return (
    <div className="space-y-6">
      <div>
        <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-900">
          ← All patients
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Add patient</h1>
      </div>
      <div className="rounded-lg border border-zinc-200 bg-white p-6">
        <NewPatientForm />
      </div>
    </div>
  );
}
