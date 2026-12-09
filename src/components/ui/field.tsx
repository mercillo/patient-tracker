import type { ReactNode } from "react";

// A form field's label + control + error message, laid out the same everywhere.
// The error's id is `${htmlFor}-error`; the control points at it with
// aria-describedby so screen readers read the error with the field.
export function Field({
  label,
  htmlFor,
  error,
  optional,
  className = "",
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-zinc-800">
        {label}
        {optional && <span className="font-normal text-zinc-400"> (optional)</span>}
      </label>
      <div className="mt-1.5">{children}</div>
      {error && (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
