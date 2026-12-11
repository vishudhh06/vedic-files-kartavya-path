import {
  isCleanedRecord,
  type ReferenceStatus,
  type StoredReference,
} from "@/lib/admin-reference";
import type { CleanedRecord } from "@/data/library";

interface DatabaseRow {
  record_id: string;
  status: ReferenceStatus;
  record: CleanedRecord;
  updated_at: string;
}

function getDatabaseConfig() {
  const rawUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!rawUrl || !serviceKey) {
    throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to enable the reference editor.");
  }

  let baseUrl: URL;
  try {
    baseUrl = new URL(rawUrl);
  } catch {
    throw new Error("SUPABASE_URL must be a valid URL.");
  }
  const isLoopback =
    baseUrl.hostname === "localhost" ||
    baseUrl.hostname === "127.0.0.1" ||
    baseUrl.hostname === "[::1]";
  if (baseUrl.protocol !== "https:" && !isLoopback) {
    throw new Error("SUPABASE_URL must use HTTPS outside localhost.");
  }

  return { baseUrl: baseUrl.origin, serviceKey };
}

function parseRows(value: unknown): DatabaseRow[] {
  if (!Array.isArray(value)) throw new Error("The reference database returned an unexpected response.");
  return value.map((item) => {
    if (
      typeof item !== "object" ||
      item === null ||
      !("record_id" in item) ||
      !("status" in item) ||
      !("record" in item) ||
      !("updated_at" in item) ||
      typeof item.record_id !== "string" ||
      (item.status !== "draft" && item.status !== "published") ||
      typeof item.updated_at !== "string" ||
      !isCleanedRecord(item.record) ||
      item.record.id !== item.record_id
    ) {
      throw new Error("The reference database contains an invalid record. Review its setup before publishing.");
    }
    return {
      record_id: item.record_id,
      status: item.status,
      record: item.record,
      updated_at: item.updated_at,
    };
  });
}

async function databaseRequest(path: string, init: RequestInit = {}) {
  const { baseUrl, serviceKey } = getDatabaseConfig();
  const response = await fetch(`${baseUrl}/rest/v1/library_references${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`Reference database request failed (${response.status}).`);
  }
  if (!body) return [];
  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new Error("The reference database returned invalid JSON.");
  }
}

function toStoredReference(row: DatabaseRow): StoredReference {
  return {
    id: row.record_id,
    status: row.status,
    record: row.record,
    updatedAt: row.updated_at,
  };
}

export async function listAdminReferences() {
  const query = new URLSearchParams({
    select: "record_id,status,record,updated_at",
    order: "updated_at.desc",
  });
  const rows = parseRows(await databaseRequest(`?${query.toString()}`));
  return rows.map(toStoredReference);
}

export async function listPublishedReferences(): Promise<CleanedRecord[]> {
  const query = new URLSearchParams({
    select: "record_id,status,record,updated_at",
    status: "eq.published",
    order: "updated_at.asc",
  });
  const rows = parseRows(await databaseRequest(`?${query.toString()}`));
  return rows.map((row) => row.record);
}

export async function insertReference(
  id: string,
  status: ReferenceStatus,
  record: CleanedRecord,
) {
  const query = new URLSearchParams({ select: "record_id,status,record,updated_at" });
  const result = parseRows(
    await databaseRequest(`?${query.toString()}`, {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ record_id: id, status, record }),
    }),
  );
  if (!result[0]) throw new Error("The reference was not saved.");
  return toStoredReference(result[0]);
}

export async function updateReference(
  id: string,
  status: ReferenceStatus,
  record: CleanedRecord,
) {
  const query = new URLSearchParams({
    select: "record_id,status,record,updated_at",
    record_id: `eq.${id}`,
  });
  const result = parseRows(
    await databaseRequest(`?${query.toString()}`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ status, record, updated_at: new Date().toISOString() }),
    }),
  );
  if (!result[0]) throw new Error("That reference no longer exists.");
  return toStoredReference(result[0]);
}

export async function deleteDraftReference(id: string) {
  const query = new URLSearchParams({
    select: "record_id",
    record_id: `eq.${id}`,
    status: "eq.draft",
  });
  const result = await databaseRequest(`?${query.toString()}`, {
    method: "DELETE",
    headers: { Prefer: "return=representation" },
  });
  if (!Array.isArray(result) || result.length === 0) {
    throw new Error("Only existing drafts can be deleted.");
  }
}
