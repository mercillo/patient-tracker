import type { NextRequest } from "next/server";
import { z } from "zod";
import { badRequest, notFound, readJson, serverError } from "@/lib/api/responses";
import { getPatient, updatePatient } from "@/lib/patients/queries";
import { patientUpdateSchema, toFieldErrors } from "@/lib/patients/schema";

// Ids are UUIDs. Anything else can't be a patient, so it's a 404, and we skip
// the database call (Postgres would reject it as an invalid uuid anyway).
const idSchema = z.uuid();

// GET /api/patients/:id → 200 { patient } · 404
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/patients/[id]">) {
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) return notFound();

  try {
    const patient = await getPatient(id);
    return patient ? Response.json({ patient }) : notFound();
  } catch (error) {
    return serverError(error);
  }
}

// PATCH /api/patients/:id → 200 { patient } · 400 { errors } · 404
// Send only the fields that change, e.g. { "status": "ACTIVE" }.
export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/patients/[id]">) {
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) return notFound();

  const body = await readJson(request);
  if (body === undefined) return badRequest({ _form: "Request body must be valid JSON" });

  const parsed = patientUpdateSchema.safeParse(body);
  if (!parsed.success) return badRequest(toFieldErrors(parsed.error));

  try {
    const patient = await updatePatient(id, parsed.data);
    return patient ? Response.json({ patient }) : notFound();
  } catch (error) {
    return serverError(error);
  }
}
