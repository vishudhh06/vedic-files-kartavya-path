import { randomUUID } from "node:crypto";
import { hasAdminSession } from "@/lib/admin-auth";
import {
  parseAdminReferenceInput,
  toCleanedRecord,
  type ReferenceStatus,
} from "@/lib/admin-reference";
import {
  deleteDraftReference,
  insertReference,
  listAdminReferences,
  updateReference,
} from "@/lib/reference-store";
import { isSameOriginRequest } from "@/lib/request-security";

export const dynamic = "force-dynamic";

function parseStatus(value: unknown): ReferenceStatus | null {
  return value === "draft" || value === "published" ? value : null;
}

function responseError(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

function canPublish(record: ReturnType<typeof toCleanedRecord>) {
  return record.sourceUrls.length > 0 || Boolean(record.pdfUrl);
}

export async function GET() {
  if (!(await hasAdminSession())) return responseError("Sign in to manage references.", 401);

  try {
    const references = await listAdminReferences();
    return Response.json({ references }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load admin reference entries:", error);
    return responseError("Could not load references from the database. Check the CMS configuration.", 503);
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return responseError("This request was not accepted.", 403);
  if (!(await hasAdminSession())) return responseError("Sign in to manage references.", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return responseError("Reference details were not valid JSON.", 400);
  }

  if (typeof body !== "object" || body === null || !("record" in body) || !("status" in body)) {
    return responseError("Reference details and a draft/publish status are required.", 400);
  }

  const parsedStatus = parseStatus(body.status);
  const parsedRecord = parseAdminReferenceInput(body.record);
  if (!parsedStatus) return responseError("Choose Draft or Published.", 400);
  if (!parsedRecord.ok) return responseError(parsedRecord.error, 400);

  const id = `USR-${randomUUID()}`;
  const record = toCleanedRecord(id, parsedRecord.content);
  if (parsedStatus === "published" && !canPublish(record)) {
    return responseError("Add at least one source URL or PDF URL before publishing.", 400);
  }

  try {
    const reference = await insertReference(id, parsedStatus, record);
    return Response.json({ reference }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not save an admin reference:", error);
    return responseError("Could not save the reference. Check the CMS database setup.", 503);
  }
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) return responseError("This request was not accepted.", 403);
  if (!(await hasAdminSession())) return responseError("Sign in to manage references.", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return responseError("Reference details were not valid JSON.", 400);
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("id" in body) ||
    typeof body.id !== "string" ||
    !body.id.startsWith("USR-") ||
    !("record" in body) ||
    !("status" in body)
  ) {
    return responseError("A valid entry ID, reference, and status are required.", 400);
  }

  const parsedStatus = parseStatus(body.status);
  const parsedRecord = parseAdminReferenceInput(body.record);
  if (!parsedStatus) return responseError("Choose Draft or Published.", 400);
  if (!parsedRecord.ok) return responseError(parsedRecord.error, 400);

  const record = toCleanedRecord(body.id, parsedRecord.content);
  if (parsedStatus === "published" && !canPublish(record)) {
    return responseError("Add at least one source URL or PDF URL before publishing.", 400);
  }

  try {
    const reference = await updateReference(body.id, parsedStatus, record);
    return Response.json({ reference }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not update an admin reference:", error);
    return responseError("Could not update the reference. Check that it still exists and the CMS is available.", 503);
  }
}

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) return responseError("This request was not accepted.", 403);
  if (!(await hasAdminSession())) return responseError("Sign in to manage references.", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return responseError("A draft ID is required.", 400);
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("id" in body) ||
    typeof body.id !== "string" ||
    !body.id.startsWith("USR-")
  ) {
    return responseError("A valid draft ID is required.", 400);
  }

  try {
    await deleteDraftReference(body.id);
    return Response.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not delete an admin draft:", error);
    return responseError("Could not delete that draft. Only saved drafts can be deleted.", 409);
  }
}
