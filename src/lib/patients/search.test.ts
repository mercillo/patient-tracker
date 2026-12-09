import { describe, expect, it } from "vitest";
import { nameMatchFilter, searchTerms } from "./search";

describe("searchTerms", () => {
  it("returns nothing for an empty search", () => {
    expect(searchTerms(undefined)).toEqual([]);
    expect(searchTerms("   ")).toEqual([]);
  });

  it("splits a full name into terms", () => {
    expect(searchTerms("  avery   whit ")).toEqual(["avery", "whit"]);
  });

  it("removes characters that could change the filter or the pattern", () => {
    expect(searchTerms("smith,status.eq.ACTIVE")).toEqual(["smith", "status.eq.ACTIVE"]);
    expect(searchTerms("a%_*b (c) \"d\" \\e")).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("keeps apostrophes and hyphens that appear in real names", () => {
    expect(searchTerms("O'Brien Smith-Jones")).toEqual(["O'Brien", "Smith-Jones"]);
  });

  it("caps the number of terms", () => {
    expect(searchTerms("a b c d e f g")).toHaveLength(5);
  });
});

describe("nameMatchFilter", () => {
  it("matches the term against all three name columns", () => {
    expect(nameMatchFilter("ann")).toBe("first_name.ilike.%ann%,middle_name.ilike.%ann%,last_name.ilike.%ann%");
  });
});
