import type { ComponentProps } from "react";

// Shared look for text inputs and selects. `aria-invalid` (set by forms when a
// field has an error) turns the border red, so styling follows accessibility.
export const fieldClasses =
  "block h-9 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 shadow-xs " +
  "placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 " +
  "aria-invalid:border-red-500 aria-invalid:focus:ring-red-500/15 disabled:bg-zinc-50 disabled:text-zinc-500";

export function Input({ className = "", ...props }: ComponentProps<"input">) {
  return <input className={`${fieldClasses} ${className}`} {...props} />;
}
