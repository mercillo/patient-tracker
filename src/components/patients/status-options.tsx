import { PATIENT_STATUSES, STATUS_LABELS } from "@/lib/patients/schema";

// The <option>s for a status <Select>: the form, the list filter and the
// quick status change all use these.
export function StatusOptions() {
  return PATIENT_STATUSES.map((status) => (
    <option key={status} value={status}>
      {STATUS_LABELS[status]}
    </option>
  ));
}
