import type { ServiceId } from "./services";

export type IssueType = "street" | "residence";

export type ContactDetails = {
  name: string;
  phone: string;
  accountNumber?: string;
};

export type Report = {
  id: string;
  service: ServiceId;
  lat: number;
  lng: number;
  type: IssueType;
  grade: 1 | 2 | 3 | 4 | 5;
  /** Public photo URL (Blob in production; data-URL only for local file store). */
  photoUrl?: string;
  note?: string;
  /** Residence only; never shown on the public map. */
  contact?: ContactDetails;
  createdAt: string;
  /** Prior pin this report renews (same issue still present). */
  repostOf?: string;
};

export type PublicReport = Omit<Report, "contact"> & {
  hasContact: boolean;
  /** ISO expiry for Dilo/Couran; null when the service does not decay. */
  expiresAt?: string | null;
  /** Hours left on the live map (utility pins only). */
  hoursRemaining?: number | null;
};

export type CreateReportInput = {
  service: ServiceId;
  lat: number;
  lng: number;
  type: IssueType;
  grade: 1 | 2 | 3 | 4 | 5;
  /** Client upload payload — never persisted as-is on Neon. */
  photoDataUrl?: string;
  /** Resolved storage URL after Blob upload (or local data-URL). */
  photoUrl?: string;
  note?: string;
  contact?: ContactDetails;
  repostOf?: string;
};

export function toPublicReport(report: Report): PublicReport {
  const { contact, ...rest } = report;
  return {
    ...rest,
    hasContact: Boolean(contact),
  };
}
