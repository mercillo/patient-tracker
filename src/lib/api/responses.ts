// Small helpers so every route answers errors in the same shape:
// { errors: { field: message } }. "_form" is for errors not tied to one field.

export function badRequest(errors: Record<string, string>) {
  return Response.json({ errors }, { status: 400 });
}

export function notFound(message = "Patient not found") {
  return Response.json({ errors: { _form: message } }, { status: 404 });
}

export function serverError(error: unknown) {
  // Log the details for us; don't send database internals to the browser.
  console.error(error);
  return Response.json({ errors: { _form: "Something went wrong. Please try again." } }, { status: 500 });
}

// request.json() throws on a missing or malformed body; return undefined instead.
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
