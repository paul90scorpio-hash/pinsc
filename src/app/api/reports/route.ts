import { NextResponse } from "next/server";
import { recordAudit } from "@/lib/audit";
import { resolvePhotoUrl } from "@/lib/photos";
import { rateLimit } from "@/lib/rate-limit";
import {
  SECURITY,
  clientIp,
  inSeychelles,
  isDuplicatePin,
  isFiniteCoord,
  isSafePhotoDataUrl,
  releaseDuplicatePinClaim,
  sanitizeNote,
  securityHeaders,
} from "@/lib/security";
import { placeLabel, warmPlaceCache } from "@/lib/open-places";
import {
  serviceHasPinDecay,
  toRepostOption,
  withLifetimeFields,
} from "@/lib/pin-lifetime";
import { isServiceId } from "@/lib/services";
import {
  StoreFullError,
  countByService,
  createReport,
  listReports,
  listRepostCandidates,
} from "@/lib/store";
import {
  toPublicReport,
  type CreateReportInput,
  type IssueType,
} from "@/lib/types";

const LIST_CACHE = "public, s-maxage=15, stale-while-revalidate=60";
const NO_STORE = "no-store";

function isIssueType(value: unknown): value is IssueType {
  return value === "street" || value === "residence";
}

function isGrade(value: unknown): value is 1 | 2 | 3 | 4 | 5 {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

function normalizePhone(value: string): string {
  return value.replace(/[\s()-]/g, "");
}

function json(data: unknown, init?: ResponseInit) {
  const res = NextResponse.json(data, init);
  const headers = securityHeaders();
  for (const [key, value] of Object.entries(headers)) {
    res.headers.set(key, value);
  }
  return res;
}

function tooMany(retryAfterSec: number) {
  const res = json(
    { error: "Too many requests — try again shortly" },
    { status: 429 },
  );
  res.headers.set("Retry-After", String(retryAfterSec));
  return res;
}

export async function GET(request: Request) {
  const ip = clientIp(request);
  const limited = await rateLimit(
    `get:${ip}`,
    SECURITY.getLimit,
    SECURITY.getWindowMs,
  );
  if (!limited.ok) return tooMany(limited.retryAfterSec);

  const { searchParams } = new URL(request.url);
  const serviceParam = searchParams.get("service");
  const summary = searchParams.get("summary");
  const nearby = searchParams.get("nearby");
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");

  try {
    if (summary === "1") {
      const res = json(await countByService());
      res.headers.set("Cache-Control", LIST_CACHE);
      return res;
    }

    if (serviceParam && !isServiceId(serviceParam)) {
      return json({ error: "Unknown service" }, { status: 400 });
    }

    // Nearby live + recently decayed pins for “repost same issue”.
    if (nearby === "1") {
      if (!serviceParam || !isServiceId(serviceParam)) {
        return json({ error: "Service required" }, { status: 400 });
      }
      if (!serviceHasPinDecay(serviceParam)) {
        return json({ options: [] });
      }
      const lat = Number(latParam);
      const lng = Number(lngParam);
      if (!isFiniteCoord(lat) || !isFiniteCoord(lng)) {
        return json({ error: "Location required" }, { status: 400 });
      }
      const candidates = await listRepostCandidates(serviceParam, lat, lng);
      await warmPlaceCache(
        candidates.map((r) => ({ lat: r.lat, lng: r.lng })),
        { maxFetches: 3 },
      );
      const options = candidates.map((r) =>
        toRepostOption(r, placeLabel(r.lat, r.lng)),
      );
      return json({ options });
    }

    const reports = await listReports(
      serviceParam && isServiceId(serviceParam) ? serviceParam : undefined,
    );
    const res = json(
      reports.map((r) => withLifetimeFields(toPublicReport(r))),
    );
    res.headers.set("Cache-Control", LIST_CACHE);
    return res;
  } catch {
    return json({ error: "Could not load reports" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limited = await rateLimit(
    `post:${ip}`,
    SECURITY.postLimit,
    SECURITY.postWindowMs,
  );
  if (!limited.ok) return tooMany(limited.retryAfterSec);

  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > SECURITY.maxBodyBytes) {
    return json({ error: "Payload too large" }, { status: 413 });
  }

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return json({ error: "Expected JSON" }, { status: 415 });
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return json({ error: "Could not read body" }, { status: 400 });
  }

  if (rawText.length > SECURITY.maxBodyBytes) {
    return json({ error: "Payload too large" }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawText) as unknown;
  } catch {
    return json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "Invalid body" }, { status: 400 });
  }

  const {
    service,
    lat,
    lng,
    type,
    grade,
    photoDataUrl,
    note,
    contact,
    repostOf,
  } = body as Record<string, unknown>;

  // Reject unexpected bulk keys that only inflate payloads.
  const allowed = new Set([
    "service",
    "lat",
    "lng",
    "type",
    "grade",
    "photoDataUrl",
    "note",
    "contact",
    "repostOf",
  ]);
  for (const key of Object.keys(body as object)) {
    if (!allowed.has(key)) {
      return json({ error: "Unexpected field" }, { status: 400 });
    }
  }

  if (typeof service !== "string" || !isServiceId(service)) {
    return json({ error: "Service required" }, { status: 400 });
  }
  if (!isFiniteCoord(lat) || !isFiniteCoord(lng)) {
    return json({ error: "Location required" }, { status: 400 });
  }
  if (!inSeychelles(lat, lng)) {
    return json({ error: "Pin must be in Seychelles" }, { status: 400 });
  }
  const isRepost =
    typeof repostOf === "string" &&
    repostOf.length > 0 &&
    repostOf.length < 80;

  // Reposts of the same issue are allowed at the same spot after decay.
  if (!isRepost && (await isDuplicatePin(ip, lat, lng))) {
    return json(
      { error: "Same spot was just reported — wait a moment" },
      { status: 429 },
    );
  }
  if (!isIssueType(type)) {
    return json({ error: "Type required" }, { status: 400 });
  }
  if (!isGrade(grade)) {
    return json({ error: "Grade required" }, { status: 400 });
  }
  if (photoDataUrl !== undefined) {
    if (typeof photoDataUrl !== "string" || !isSafePhotoDataUrl(photoDataUrl)) {
      return json({ error: "Photo too large or invalid" }, { status: 400 });
    }
  }
  if (note !== undefined && typeof note !== "string") {
    return json({ error: "Invalid note" }, { status: 400 });
  }

  const { SERVICES } = await import("@/lib/services");
  const config = SERVICES[service];

  if (type === "residence" && !config.allowResidence) {
    return json(
      { error: "Residence reports not used for this service" },
      { status: 400 },
    );
  }

  let contactDetails: CreateReportInput["contact"];

  if (type === "residence" && config.requireContactForResidence) {
    if (!contact || typeof contact !== "object" || Array.isArray(contact)) {
      return json(
        { error: "Your details are required for residence reports" },
        { status: 400 },
      );
    }
    const { name, phone, accountNumber } = contact as Record<string, unknown>;
    if (typeof name !== "string" || name.trim().length < 2) {
      return json({ error: "Name required" }, { status: 400 });
    }
    if (typeof phone !== "string" || normalizePhone(phone).length < 6) {
      return json({ error: "Phone number required" }, { status: 400 });
    }
    if (
      accountNumber !== undefined &&
      accountNumber !== "" &&
      typeof accountNumber !== "string"
    ) {
      return json({ error: "Invalid account number" }, { status: 400 });
    }
    contactDetails = {
      name: name.trim().slice(0, 80),
      phone: normalizePhone(phone).slice(0, 20),
      accountNumber:
        typeof accountNumber === "string" && accountNumber.trim()
          ? accountNumber.trim().slice(0, 40)
          : undefined,
    };
  } else if (contact !== undefined) {
    // Street reports must not smuggle contact payloads.
    return json({ error: "Contact not allowed for this report" }, { status: 400 });
  }

  if (repostOf !== undefined && !isRepost) {
    return json({ error: "Invalid repost reference" }, { status: 400 });
  }
  if (isRepost && !serviceHasPinDecay(service)) {
    return json(
      { error: "Repost is only for water and electricity pins" },
      { status: 400 },
    );
  }

  let photoUrl: string | undefined;
  try {
    photoUrl = await resolvePhotoUrl(
      typeof photoDataUrl === "string" ? photoDataUrl : undefined,
    );
  } catch {
    return json({ error: "Could not store photo" }, { status: 503 });
  }

  const input: CreateReportInput = {
    service,
    lat,
    lng,
    type,
    grade,
    photoUrl,
    note: typeof note === "string" ? sanitizeNote(note) || undefined : undefined,
    contact: contactDetails,
    repostOf: isRepost ? (repostOf as string) : undefined,
  };

  try {
    const report = await createReport(input);
    void recordAudit({
      event: "report_create",
      ip,
      userAgent: request.headers.get("user-agent"),
      path: "/api/reports",
      detail: `${service}:${type}`,
    });
    const res = json(withLifetimeFields(toPublicReport(report)), { status: 201 });
    res.headers.set("Cache-Control", NO_STORE);
    return res;
  } catch (err) {
    if (!isRepost) {
      await releaseDuplicatePinClaim(ip, lat, lng);
    }
    if (err instanceof StoreFullError) {
      return json(
        { error: "Too many open reports — try again later" },
        { status: 503 },
      );
    }
    return json({ error: "Could not save report" }, { status: 503 });
  }
}
