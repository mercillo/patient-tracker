import { describe, expect, it } from "vitest";
import { toInsertRow, toPatient, toUpdateRow } from "./mapper";
import { patientSchema } from "./schema";

const row = {
  id: "8f14e45f-ceea-4f6a-9f1b-2a3c4d5e6f70",
  first_name: "Avery",
  middle_name: null,
  last_name: "Whitlock",
  date_of_birth: "2019-03-14",
  status: "ACTIVE" as const,
  street1: "418 Larkspur Ln",
  street2: null,
  city: "Austin",
  state: "TX",
  zip: "78704",
  created_at: "2026-12-01T00:00:00+00:00",
  updated_at: "2026-12-02T00:00:00+00:00",
};

describe("mapper", () => {
  it("turns a DB row into the camelCase API shape", () => {
    const patient = toPatient(row);
    expect(patient).toMatchObject({ firstName: "Avery", dateOfBirth: "2019-03-14", middleName: null });
    expect(patient).not.toHaveProperty("first_name");
  });

  it("round-trips a new patient into a full insert row", () => {
    const insert = toInsertRow({ ...toPatient(row), state: "TX" });
    expect(insert).toEqual({
      first_name: "Avery",
      middle_name: null,
      last_name: "Whitlock",
      date_of_birth: "2019-03-14",
      status: "ACTIVE",
      street1: "418 Larkspur Ln",
      street2: null,
      city: "Austin",
      state: "TX",
      zip: "78704",
    });
  });

  it("only includes fields present in an update, keeping null (clear) values", () => {
    expect(toUpdateRow({ status: "CHURNED" })).toEqual({ status: "CHURNED" });
    expect(toUpdateRow({ middleName: null, city: "Dallas" })).toEqual({ middle_name: null, city: "Dallas" });
  });

  // toInsertRow is checked by its types, but toUpdateRow can't be (every field is
  // optional), so this catches a new field that was left out of toUpdateRow.
  it("copies every field in a full update", () => {
    const input = patientSchema.parse({ ...toPatient(row), middleName: "Jo", street2: "Apt 4" });
    expect(toUpdateRow(input)).toEqual(toInsertRow(input));
  });
});
