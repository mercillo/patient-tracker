import type { ComponentProps } from "react";
import { fieldClasses } from "./input";

// A native <select>: keyboard and screen-reader support come free, phones show
// their own picker, and React Hook Form's register() works on it directly.
export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return <select className={`${fieldClasses} pr-8 ${className}`} {...props} />;
}
