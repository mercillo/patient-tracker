// Name search → Supabase filters.
//
// "avery whit" is split into terms; every term must match the first, middle
// or last name (so a full name works). Characters that mean something in a
// Supabase filter (`,` `(` `)` `"` `\`) or in an ILIKE pattern (`%` `_` `*`)
// are removed, so typed text can't change the query.

const UNSAFE_CHARACTERS = /[,()"\\%_*]/g;

export function searchTerms(q: string | undefined): string[] {
  if (!q) return [];
  return q
    .replace(UNSAFE_CHARACTERS, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5); // more terms than this isn't a name search
}

// One `.or(...)` filter for one term: matches any of the three name columns.
export function nameMatchFilter(term: string): string {
  return ["first_name", "middle_name", "last_name"].map((column) => `${column}.ilike.%${term}%`).join(",");
}
