"use client";

import { useRouter } from "next/navigation";
import { createPatient } from "@/lib/patients/api-client";
import { PatientForm } from "./patient-form";

// Creates the patient, then goes to their page with a one-time success message.
export function NewPatientForm() {
  const router = useRouter();

  return (
    <PatientForm
      submitLabel="Add patient"
      onCancel={() => router.push("/")}
      onSubmit={async (values) => {
        const patient = await createPatient(values);
        router.push(`/patients/${patient.id}?created=1`);
      }}
    />
  );
}
