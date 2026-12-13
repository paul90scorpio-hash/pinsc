import type { ServiceId } from "@/lib/services";
import type { CreateReportInput, Report } from "@/lib/types";
import * as fileStore from "./file";
import * as neonStore from "./neon";

export { StoreFullError } from "./errors";
export { SEED_REPORTS } from "./seed";

function useNeon(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export async function listReports(
  service?: ServiceId,
  options?: { includeExpired?: boolean },
): Promise<Report[]> {
  if (useNeon()) return neonStore.listReports(service, options);
  return fileStore.listReports(service, options);
}

export async function listRepostCandidates(
  service: ServiceId,
  lat: number,
  lng: number,
): Promise<Report[]> {
  if (useNeon()) return neonStore.listRepostCandidates(service, lat, lng);
  return fileStore.listRepostCandidates(service, lat, lng);
}

export async function countByService(): Promise<Record<ServiceId, number>> {
  if (useNeon()) return neonStore.countByService();
  return fileStore.countByService();
}

export async function createReport(input: CreateReportInput): Promise<Report> {
  if (useNeon()) return neonStore.createReport(input);
  return fileStore.createReport(input);
}
