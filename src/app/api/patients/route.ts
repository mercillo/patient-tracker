import type { NextRequest } from "next/server";
import { badRequest, readJson, serverError } from "@/lib/api/responses";
import { createPatient, listPatients } from "@/lib/patients/queries";
import { patientListQuerySchema, patientSchema, toFieldErrors } from "@/lib/patients/schema";

// GET /api/patients?status=ACTIVE&q=smith → 200 { patients, total }
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const parsed = patientListQuerySchema.safeParse({
    status: params.get("status") || undefined,
    q: params.get("q") || undefined,
  });
  if (!parsed.success) return badRequest(toFieldErrors(parsed.error));

  try {
    return Response.json(await listPatients(parsed.data));
  } catch (error) {
    return serverError(error);
  }
}

// POST /api/patients → 201 { patient } · 400 { errors }
export async function POST(request: NextRequest) {
  const body = await readJson(request);
  if (body === undefined) return badRequest({ _form: "Request body must be valid JSON" });

  const parsed = patientSchema.safeParse(body);
  if (!parsed.success) return badRequest(toFieldErrors(parsed.error));

  try {
    const patient = await createPatient(parsed.data);
    return Response.json({ patient }, { status: 201, headers: { Location: `/api/patients/${patient.id}` } });
  } catch (error) {
    return serverError(error);
  }
}
