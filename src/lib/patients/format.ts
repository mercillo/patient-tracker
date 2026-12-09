import { todayISO } from "./schema";

// Display helpers. Dates stay as YYYY-MM-DD strings until the moment they're
// shown, and are always formatted in UTC so a birthday never shifts a day.

type Named = { firstName: string; middleName: string | null; lastName: string };

export function fullName(patient: Named): string {
  return [patient.firstName, patient.middleName, patient.lastName].filter(Boolean).join(" ");
}

// "2019-03-14" → "Mar 14, 2019"
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Whole years between a date of birth and today (both YYYY-MM-DD).
export function ageInYears(dateOfBirth: string, today: string = todayISO()): number {
  const [birthYear, birthMonth, birthDay] = dateOfBirth.split("-").map(Number);
  const [year, month, day] = today.split("-").map(Number);
  const hadBirthdayThisYear = month > birthMonth || (month === birthMonth && day >= birthDay);
  return year - birthYear - (hadBirthdayThisYear ? 0 : 1);
}

// 0 → "Under 1", 1 → "1 yr", 6 → "6 yrs"
export function formatAge(years: number): string {
  if (years < 1) return "Under 1";
  return years === 1 ? "1 yr" : `${years} yrs`;
}
