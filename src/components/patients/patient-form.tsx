"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldPath } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ApiError } from "@/lib/patients/api-client";
import type { Patient } from "@/lib/patients/mapper";
import {
  patientSchema,
  todayISO,
  type PatientFormValues,
  type PatientInput,
} from "@/lib/patients/schema";
import { US_STATES } from "@/lib/patients/us-states";
import { StatusOptions } from "./status-options";

// The add/edit patient form. React Hook Form tracks the values and errors;
// the shared Zod schema decides what's valid (the API runs the same schema).
// `onSubmit` gets clean values: trimmed, blanks turned into null.

type Props = {
  defaultValues?: Partial<PatientFormValues>;
  submitLabel: string;
  onSubmit: (values: PatientInput) => Promise<void>;
  onCancel?: () => void;
};

export function PatientForm({ defaultValues, submitLabel, onSubmit, onCancel }: Props) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PatientFormValues, unknown, PatientInput>({
    resolver: zodResolver(patientSchema),
    defaultValues: { status: "INQUIRY", ...defaultValues },
    mode: "onTouched", // first check a field when you leave it, then live as you fix it
  });

  // Everything a field's control needs: register() for the value,
  // plus id + aria attributes that link it to its label and error.
  function control(name: FieldPath<PatientFormValues>) {
    const hasError = Boolean(errors[name]);
    return {
      id: name,
      "aria-invalid": hasError || undefined,
      "aria-describedby": hasError ? `${name}-error` : undefined,
      ...register(name),
    };
  }

  async function submit(values: PatientInput) {
    try {
      await onSubmit(values);
    } catch (error) {
      // The server validates too. Put its field errors next to the fields.
      let fieldErrorCount = 0;
      if (error instanceof ApiError) {
        for (const [field, message] of Object.entries(error.fieldErrors)) {
          if (field in patientSchema.shape) {
            setError(field as FieldPath<PatientFormValues>, { message });
            fieldErrorCount++;
          }
        }
      }
      setError("root", {
        message:
          fieldErrorCount > 0
            ? "Please fix the highlighted fields."
            : error instanceof Error
              ? error.message
              : "Something went wrong. Please try again.",
      });
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-8">
      {errors.root && <Alert tone="error">{errors.root.message}</Alert>}

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-zinc-900">Patient</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="First name" htmlFor="firstName" error={errors.firstName?.message}>
            <Input autoComplete="off" {...control("firstName")} />
          </Field>
          <Field label="Middle name" htmlFor="middleName" error={errors.middleName?.message} optional>
            <Input autoComplete="off" {...control("middleName")} />
          </Field>
          <Field label="Last name" htmlFor="lastName" error={errors.lastName?.message}>
            <Input autoComplete="off" {...control("lastName")} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Date of birth" htmlFor="dateOfBirth" error={errors.dateOfBirth?.message}>
            {/* max is set on focus, not as a prop: this page is prerendered, so a
                prop would be stuck on the date the site was built. */}
            <Input
              type="date"
              onFocus={(event) => {
                event.currentTarget.max = todayISO();
              }}
              {...control("dateOfBirth")}
            />
          </Field>
          <Field label="Status" htmlFor="status" error={errors.status?.message}>
            <Select {...control("status")}>
              <StatusOptions />
            </Select>
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-zinc-900">Address</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Street address" htmlFor="street1" error={errors.street1?.message} className="sm:col-span-2">
            <Input autoComplete="off" {...control("street1")} />
          </Field>
          <Field label="Apt / suite" htmlFor="street2" error={errors.street2?.message} optional>
            <Input autoComplete="off" {...control("street2")} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="City" htmlFor="city" error={errors.city?.message}>
            <Input autoComplete="off" {...control("city")} />
          </Field>
          <Field label="State" htmlFor="state" error={errors.state?.message}>
            <Select {...control("state")}>
              <option value="">Select a state</option>
              {US_STATES.map((state) => (
                <option key={state.code} value={state.code}>
                  {state.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="ZIP code" htmlFor="zip" error={errors.zip?.message}>
            <Input inputMode="numeric" autoComplete="off" placeholder="12345" {...control("zip")} />
          </Field>
        </div>
      </fieldset>

      <div className="flex justify-end gap-3 border-t border-zinc-200 pt-6">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

// An existing patient → form values. The DB's null becomes "" for the inputs.
// Required<> makes a forgotten field a type error, even an optional one.
export function toFormValues(patient: Patient): Required<PatientFormValues> {
  return {
    firstName: patient.firstName,
    middleName: patient.middleName ?? "",
    lastName: patient.lastName,
    dateOfBirth: patient.dateOfBirth,
    status: patient.status,
    street1: patient.street1,
    street2: patient.street2 ?? "",
    city: patient.city,
    state: patient.state as PatientFormValues["state"],
    zip: patient.zip,
  };
}
