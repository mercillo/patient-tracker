import type { ReactNode } from "react";

type Tone = "success" | "error";

const tones: Record<Tone, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  error: "border-red-200 bg-red-50 text-red-800",
};

// A message banner. Success uses role="status" (announced politely);
// errors use role="alert" (announced right away).
export function Alert({ tone, children, onDismiss }: { tone: Tone; children: ReactNode; onDismiss?: () => void }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start justify-between gap-4 rounded-md border px-4 py-3 text-sm ${tones[tone]}`}
    >
      <div>{children}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="-m-1 rounded p-1 leading-none opacity-70 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-current"
          aria-label="Dismiss"
        >
          ✕
        </button>
      )}
    </div>
  );
}
