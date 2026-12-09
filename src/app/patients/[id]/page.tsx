import type { Metadata } from "next";
import Link from "next/link";
import { PatientDetail } from "@/components/patients/patient-detail";

export const metadata: Metadata = { title: "Patient · Patient Tracker" };

// "/patients/:id" — view, quick status change, and edit.
// `?created=1` (set after adding a patient) shows a one-time success message.
export default async function PatientPage(props: PageProps<"/patients/[id]">) {
  const { id } = await props.params;
  const { created } = await props.searchParams;

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-900">
        ← All patients
      </Link>
      <PatientDetail id={id} justCreated={created === "1"} />
    </div>
  );
}
