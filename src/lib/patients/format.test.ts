import { describe, expect, it } from "vitest";
import { ageInYears, formatAge, formatDate, fullName } from "./format";

describe("fullName", () => {
  it("includes the middle name only when there is one", () => {
    expect(fullName({ firstName: "Avery", middleName: "June", lastName: "Whitlock" })).toBe("Avery June Whitlock");
    expect(fullName({ firstName: "Mateo", middleName: null, lastName: "Ferreira" })).toBe("Mateo Ferreira");
  });
});

describe("formatDate", () => {
  it("formats without shifting the day", () => {
    expect(formatDate("2019-03-14")).toBe("Mar 14, 2019");
    expect(formatDate("2020-01-01")).toBe("Jan 1, 2020");
  });
});

describe("ageInYears", () => {
  it("counts a birthday only once it has happened this year", () => {
    expect(ageInYears("2019-03-14", "2026-03-13")).toBe(6);
    expect(ageInYears("2019-03-14", "2026-03-14")).toBe(7);
  });

  it("handles a leap-day birthday", () => {
    expect(ageInYears("2020-02-29", "2026-02-28")).toBe(5);
    expect(ageInYears("2020-02-29", "2026-03-01")).toBe(6);
  });

  it("is 0 for a baby", () => {
    expect(ageInYears("2026-06-01", "2026-12-08")).toBe(0);
  });
});

describe("formatAge", () => {
  it("reads naturally", () => {
    expect(formatAge(0)).toBe("Under 1");
    expect(formatAge(1)).toBe("1 yr");
    expect(formatAge(6)).toBe("6 yrs");
  });
});
