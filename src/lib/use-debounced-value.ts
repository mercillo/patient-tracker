import { useEffect, useState } from "react";

// Returns `value`, but only after it has stopped changing for `delayMs`.
// Used so search sends one request after typing pauses, not one per keystroke.
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer); // value changed again: restart the wait
  }, [value, delayMs]);

  return debounced;
}
