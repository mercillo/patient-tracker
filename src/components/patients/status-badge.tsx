import { STATUS_LABELS, type PatientStatus } from "@/lib/patients/schema";

// Each status gets its own color, but the label is always shown as text too,
// so color is never the only signal.
const STATUS_STYLES: Record<PatientStatus, string> = {
  INQUIRY: "bg-sky-50 text-sky-700 ring-sky-600/20",
  ONBOARDING: "bg-amber-50 text-amber-800 ring-amber-600/25",
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  CHURNED: "bg-zinc-100 text-zinc-600 ring-zinc-500/20",
};

export function StatusBadge({ status }: { status: PatientStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[status]}`}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {STATUS_LABELS[status]}
    </span>
  );
}
