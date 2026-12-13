import { haversineM } from "./grid-outages";
import type { ServiceId } from "./services";
import type { PublicReport, Report } from "./types";

/** Dilo + Kouran pins drop off the live map after this. */
export const UTILITY_PIN_TTL_MS = 24 * 60 * 60 * 1000;

/** How far away a new pin can be to offer “repost same issue”. */
export const REPOST_NEAR_M = 120;

/** Keep expired utility pins available for repost this long after they decay. */
export const REPOST_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** Purge utility pins from disk after this (repost window + buffer). */
export const UTILITY_PURGE_AFTER_MS = REPOST_WINDOW_MS + UTILITY_PIN_TTL_MS;

export function serviceHasPinDecay(service: ServiceId): boolean {
  return service === "water" || service === "electricity";
}

export function pinTtlMs(service: ServiceId): number | null {
  return serviceHasPinDecay(service) ? UTILITY_PIN_TTL_MS : null;
}

export function isReportLive(
  report: Pick<Report, "service" | "createdAt">,
  now = Date.now(),
): boolean {
  const ttl = pinTtlMs(report.service);
  if (ttl == null) return true;
  return now - new Date(report.createdAt).getTime() < ttl;
}

export function expiresAtIso(
  report: Pick<Report, "service" | "createdAt">,
): string | null {
  const ttl = pinTtlMs(report.service);
  if (ttl == null) return null;
  return new Date(new Date(report.createdAt).getTime() + ttl).toISOString();
}

export function hoursRemaining(
  report: Pick<Report, "service" | "createdAt">,
  now = Date.now(),
): number | null {
  const exp = expiresAtIso(report);
  if (!exp) return null;
  return Math.max(0, (new Date(exp).getTime() - now) / 3_600_000);
}

/** Expired but still recent enough to offer as a repost template. */
export function isRepostCandidate(
  report: Pick<Report, "service" | "createdAt">,
  now = Date.now(),
): boolean {
  if (!serviceHasPinDecay(report.service)) return false;
  const age = now - new Date(report.createdAt).getTime();
  return age < UTILITY_PIN_TTL_MS + REPOST_WINDOW_MS;
}

export function findNearbyForRepost(
  reports: Report[],
  service: ServiceId,
  lat: number,
  lng: number,
  now = Date.now(),
): Report[] {
  if (!serviceHasPinDecay(service)) return [];

  return reports
    .filter(
      (r) =>
        r.service === service &&
        isRepostCandidate(r, now) &&
        haversineM(r, { lat, lng }) <= REPOST_NEAR_M,
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 6);
}

export type RepostOption = {
  id: string;
  type: Report["type"];
  grade: Report["grade"];
  note?: string;
  placeHint: string;
  status: "live" | "expired";
  openForOrExpired: string;
};

export function toRepostOption(
  report: Report,
  placeHint: string,
  now = Date.now(),
): RepostOption {
  const live = isReportLive(report, now);
  const ageMs = now - new Date(report.createdAt).getTime();
  const mins = Math.floor(ageMs / 60_000);
  let openForOrExpired: string;
  if (live) {
    const left = hoursRemaining(report, now);
    openForOrExpired =
      left != null && left < 24
        ? `still on map · ~${Math.max(1, Math.ceil(left))}h left`
        : "still on map";
  } else {
    const expiredAgo = Math.floor((ageMs - UTILITY_PIN_TTL_MS) / 3_600_000);
    openForOrExpired =
      expiredAgo < 1
        ? "decayed under an hour ago"
        : `decayed ~${expiredAgo}h ago`;
  }

  return {
    id: report.id,
    type: report.type,
    grade: report.grade,
    note: report.note,
    placeHint,
    status: live ? "live" : "expired",
    openForOrExpired,
  };
}

export function withLifetimeFields(
  report: PublicReport,
  now = Date.now(),
): PublicReport {
  const exp = expiresAtIso(report);
  const hours = hoursRemaining(report, now);
  return {
    ...report,
    expiresAt: exp,
    hoursRemaining:
      hours == null ? null : Math.round(hours * 10) / 10,
  };
}
