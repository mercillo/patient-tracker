import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { z } from "zod";
import { patientSchema, patientUpdateSchema, toFieldErrors } from "./schema";

// A valid patient; each test changes one thing.
const valid = {
  firstName: "Avery",
  middleName: "June",
  lastName: "Whitlock",
  dateOfBirth: "2019-03-14",
  status: "ACTIVE",
  street1: "418 Larkspur Ln",
  street2: "",
  city: "Austin",
  state: "TX",
  zip: "78704",
};

// Field errors for an input, in the API's { field: message } shape.
function errorsFor(input: unknown, schema: z.ZodType = patientSchema) {
  const result = schema.safeParse(input);
  return result.success ? {} : toFieldErrors(result.error);
}

// Pin "today" so date-of-birth tests don't depend on when they run.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 8, 12, 0, 0)); // Dec 8 2026, local noon
});
afterEach(() => {
  vi.useRealTimers();
});

describe("patientSchema (create)", () => {
  it("accepts a valid patient", () => {
    expect(patientSchema.safeParse(valid).success).toBe(true);
  });

  it("trims names and turns blank optional fields into null", () => {
    const parsed = patientSchema.parse({ ...valid, firstName: "  Avery  ", middleName: "   " });
    expect(parsed.firstName).toBe("Avery");
    expect(parsed.middleName).toBeNull();
    expect(parsed.street2).toBeNull();
  });

  it("defaults status to INQUIRY for a new patient", () => {
    const withoutStatus: Record<string, unknown> = { ...valid };
    delete withoutStatus.status;
    expect(patientSchema.parse(withoutStatus).status).toBe("INQUIRY");
  });

  it("requires first name, last name and the address fields", () => {
    const errors = errorsFor({});
    expect(Object.keys(errors).sort()).toEqual(
      ["city", "dateOfBirth", "firstName", "lastName", "state", "street1", "zip"].sort(),
    );
    expect(errors.firstName).toBe("First name is required");
  });

  it("treats a whitespace-only name as missing", () => {
    expect(errorsFor({ ...valid, lastName: "   " }).lastName).toBe("Last name is required");
  });

  it("rejects names over 50 characters", () => {
    expect(errorsFor({ ...valid, firstName: "a".repeat(51) }).firstName).toMatch(/50 characters/);
  });

  it("rejects an unknown status", () => {
    expect(errorsFor({ ...valid, status: "PENDING" }).status).toBeDefined();
  });

  describe("dateOfBirth", () => {
    it("rejects a malformed or impossible date", () => {
      expect(errorsFor({ ...valid, dateOfBirth: "03/14/2019" }).dateOfBirth).toBe("Enter a valid date");
      expect(errorsFor({ ...valid, dateOfBirth: "2021-02-30" }).dateOfBirth).toBe("Enter a valid date");
    });

    it("accepts today and a leap day", () => {
      expect(errorsFor({ ...valid, dateOfBirth: "2026-12-08" })).toEqual({});
      expect(errorsFor({ ...valid, dateOfBirth: "2020-02-29" })).toEqual({});
    });

    it("rejects a date in the future", () => {
      expect(errorsFor({ ...valid, dateOfBirth: "2026-12-09" }).dateOfBirth).toBe(
        "Date of birth can't be in the future",
      );
    });

    it("rejects a date more than 120 years ago", () => {
      expect(errorsFor({ ...valid, dateOfBirth: "1906-12-08" })).toEqual({});
      expect(errorsFor({ ...valid, dateOfBirth: "1906-12-07" }).dateOfBirth).toBe(
        "Date of birth can't be more than 120 years ago",
      );
    });
  });

  describe("address", () => {
    it("accepts 5-digit and ZIP+4, keeping leading zeros", () => {
      expect(patientSchema.parse({ ...valid, zip: "02906" }).zip).toBe("02906");
      expect(errorsFor({ ...valid, zip: "53211-4410" })).toEqual({});
    });

    it("says a blank ZIP is required, not malformed", () => {
      expect(errorsFor({ ...valid, zip: "" }).zip).toBe("ZIP code is required");
    });

    it("rejects a malformed ZIP", () => {
      for (const zip of ["1234", "123456", "12345-67", "abcde"]) {
        expect(errorsFor({ ...valid, zip }).zip).toBe("Use 12345 or 12345-6789");
      }
    });

    it("only accepts real two-letter state codes", () => {
      expect(errorsFor({ ...valid, state: "DC" })).toEqual({});
      expect(errorsFor({ ...valid, state: "tx" }).state).toBe("Choose a state");
      expect(errorsFor({ ...valid, state: "ZZ" }).state).toBe("Choose a state");
    });
  });

  it("drops fields that aren't part of a patient", () => {
    const parsed = patientSchema.parse({ ...valid, id: "abc", createdAt: "2020-01-01" });
    expect(parsed).not.toHaveProperty("id");
    expect(parsed).not.toHaveProperty("createdAt");
  });
});

describe("patientUpdateSchema (PATCH)", () => {
  it("accepts a status-only change without touching other fields", () => {
    expect(patientUpdateSchema.parse({ status: "CHURNED" })).toEqual({ status: "CHURNED" });
  });

  it("does not reset status when an edit leaves it out", () => {
    expect(patientUpdateSchema.parse({ city: "Dallas" })).toEqual({ city: "Dallas" });
  });

  it("turns a cleared optional field into null, so the DB value is removed", () => {
    expect(patientUpdateSchema.parse({ middleName: "" })).toEqual({ middleName: null });
  });

  it("still validates the fields it's given", () => {
    expect(errorsFor({ zip: "123" }, patientUpdateSchema).zip).toBe("Use 12345 or 12345-6789");
  });

  it("rejects an empty update", () => {
    expect(errorsFor({}, patientUpdateSchema)._form).toBe("Nothing to update");
  });
});
