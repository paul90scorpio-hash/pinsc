import type { ContactDetails, Report } from "@/lib/types";
import type { ServiceId } from "@/lib/services";
import { isServiceId } from "@/lib/services";

/** Accept legacy `photoDataUrl` rows from older JSON files. */
type LegacyReport = Report & { photoDataUrl?: string };

export function normalizeReport(raw: unknown): Report | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as LegacyReport;
  if (typeof r.id !== "string" || !r.id) return null;
  if (typeof r.service !== "string" || !isServiceId(r.service)) return null;
  if (typeof r.lat !== "number" || typeof r.lng !== "number") return null;
  if (r.type !== "street" && r.type !== "residence") return null;
  if (![1, 2, 3, 4, 5].includes(r.grade as number)) return null;
  if (typeof r.createdAt !== "string") return null;

  const photoUrl =
    typeof r.photoUrl === "string" && r.photoUrl
      ? r.photoUrl
      : typeof r.photoDataUrl === "string" && r.photoDataUrl
        ? r.photoDataUrl
        : undefined;

  let contact: ContactDetails | undefined;
  if (r.contact && typeof r.contact === "object" && !Array.isArray(r.contact)) {
    const c = r.contact as ContactDetails;
    if (typeof c.name === "string" && typeof c.phone === "string") {
      contact = {
        name: c.name,
        phone: c.phone,
        accountNumber:
          typeof c.accountNumber === "string" ? c.accountNumber : undefined,
      };
    }
  }

  return {
    id: r.id,
    service: r.service as ServiceId,
    lat: r.lat,
    lng: r.lng,
    type: r.type,
    grade: r.grade,
    photoUrl,
    note: typeof r.note === "string" ? r.note : undefined,
    contact,
    createdAt: r.createdAt,
    repostOf: typeof r.repostOf === "string" ? r.repostOf : undefined,
  };
}
