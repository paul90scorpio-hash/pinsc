import { neon } from "@neondatabase/serverless";
import {
  UTILITY_PURGE_AFTER_MS,
  findNearbyForRepost,
  isReportLive,
} from "@/lib/pin-lifetime";
import { SECURITY } from "@/lib/security";
import type { ServiceId } from "@/lib/services";
import type { ContactDetails, CreateReportInput, Report } from "@/lib/types";
import { StoreFullError } from "./errors";

type ReportRow = {
  id: string;
  service: string;
  lat: number;
  lng: number;
  type: string;
  grade: number;
  note: string | null;
  photo_url: string | null;
  contact: ContactDetails | null;
  created_at: string | Date;
  repost_of: string | null;
};

function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return neon(url);
}

function parseContact(value: unknown): ContactDetails | undefined {
  if (!value) return undefined;
  const obj =
    typeof value === "string"
      ? (JSON.parse(value) as ContactDetails)
      : (value as ContactDetails);
  if (typeof obj?.name !== "string" || typeof obj?.phone !== "string") {
    return undefined;
  }
  return {
    name: obj.name,
    phone: obj.phone,
    accountNumber:
      typeof obj.accountNumber === "string" ? obj.accountNumber : undefined,
  };
}

function rowToReport(row: ReportRow): Report {
  const createdAt =
    typeof row.created_at === "string"
      ? row.created_at
      : row.created_at.toISOString();
  return {
    id: row.id,
    service: row.service as ServiceId,
    lat: Number(row.lat),
    lng: Number(row.lng),
    type: row.type as Report["type"],
    grade: row.grade as Report["grade"],
    note: row.note ?? undefined,
    photoUrl: row.photo_url ?? undefined,
    contact: parseContact(row.contact),
    createdAt,
    repostOf: row.repost_of ?? undefined,
  };
}

export async function listReports(
  service?: ServiceId,
  options?: { includeExpired?: boolean },
): Promise<Report[]> {
  const db = sql();
  const now = Date.now();
  const purgeBefore = new Date(now - UTILITY_PURGE_AFTER_MS).toISOString();

  // Best-effort prune of very old utility pins.
  void db`
    DELETE FROM reports
    WHERE service IN ('water', 'electricity')
      AND created_at < ${purgeBefore}::timestamptz
  `.catch(() => undefined);

  const rows = service
    ? ((await db`
        SELECT id, service, lat, lng, type, grade, note, photo_url, contact,
               created_at, repost_of
        FROM reports
        WHERE service = ${service}
        ORDER BY created_at DESC
        LIMIT ${SECURITY.maxReports}
      `) as ReportRow[])
    : ((await db`
        SELECT id, service, lat, lng, type, grade, note, photo_url, contact,
               created_at, repost_of
        FROM reports
        ORDER BY created_at DESC
        LIMIT ${SECURITY.maxReports}
      `) as ReportRow[]);

  const reports = rows.map(rowToReport);
  if (options?.includeExpired) return reports;
  return reports.filter((r) => isReportLive(r, now));
}

export async function listRepostCandidates(
  service: ServiceId,
  lat: number,
  lng: number,
): Promise<Report[]> {
  const reports = await listReports(service, { includeExpired: true });
  return findNearbyForRepost(reports, service, lat, lng);
}

export async function countByService(): Promise<Record<ServiceId, number>> {
  const db = sql();
  const now = Date.now();
  const rows = (await db`
    SELECT service, created_at
    FROM reports
  `) as Array<{ service: string; created_at: string | Date }>;

  const counts: Record<ServiceId, number> = {
    water: 0,
    electricity: 0,
    traffic: 0,
    potholes: 0,
  };
  for (const row of rows) {
    const service = row.service as ServiceId;
    if (!(service in counts)) continue;
    const createdAt =
      typeof row.created_at === "string"
        ? row.created_at
        : row.created_at.toISOString();
    if (!isReportLive({ service, createdAt }, now)) continue;
    counts[service] += 1;
  }
  return counts;
}

export async function createReport(input: CreateReportInput): Promise<Report> {
  const db = sql();

  const countRows = (await db`SELECT COUNT(*)::int AS n FROM reports`) as Array<{
    n: number;
  }>;
  const total = countRows[0]?.n ?? 0;

  if (total >= SECURITY.maxReports) {
    // Drop oldest non-seed rows to keep capacity.
    await db`
      DELETE FROM reports
      WHERE id IN (
        SELECT id FROM reports
        WHERE id NOT LIKE 'seed-%'
        ORDER BY created_at ASC
        LIMIT 50
      )
    `;
    const again = (await db`SELECT COUNT(*)::int AS n FROM reports`) as Array<{
      n: number;
    }>;
    if ((again[0]?.n ?? 0) >= SECURITY.maxReports) {
      throw new StoreFullError();
    }
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const contactJson = input.contact ? JSON.stringify(input.contact) : null;
  const photoUrl = input.photoUrl ?? null;

  if (contactJson) {
    await db`
      INSERT INTO reports (
        id, service, lat, lng, type, grade, note, photo_url, contact, created_at, repost_of
      ) VALUES (
        ${id},
        ${input.service},
        ${input.lat},
        ${input.lng},
        ${input.type},
        ${input.grade},
        ${input.note?.trim() || null},
        ${photoUrl},
        ${contactJson}::jsonb,
        ${createdAt}::timestamptz,
        ${input.repostOf ?? null}
      )
    `;
  } else {
    await db`
      INSERT INTO reports (
        id, service, lat, lng, type, grade, note, photo_url, contact, created_at, repost_of
      ) VALUES (
        ${id},
        ${input.service},
        ${input.lat},
        ${input.lng},
        ${input.type},
        ${input.grade},
        ${input.note?.trim() || null},
        ${photoUrl},
        NULL,
        ${createdAt}::timestamptz,
        ${input.repostOf ?? null}
      )
    `;
  }

  return {
    id,
    service: input.service,
    lat: input.lat,
    lng: input.lng,
    type: input.type,
    grade: input.grade,
    photoUrl: photoUrl ?? undefined,
    note: input.note?.trim() || undefined,
    contact: input.contact,
    createdAt,
    repostOf: input.repostOf,
  };
}
