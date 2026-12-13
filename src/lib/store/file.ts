import { promises as fs } from "fs";
import path from "path";
import {
  UTILITY_PURGE_AFTER_MS,
  findNearbyForRepost,
  isReportLive,
  serviceHasPinDecay,
} from "@/lib/pin-lifetime";
import { SECURITY } from "@/lib/security";
import type { ServiceId } from "@/lib/services";
import type { CreateReportInput, Report } from "@/lib/types";
import { normalizeReport } from "./normalize";
import { SEED_REPORTS } from "./seed";
import { StoreFullError } from "./errors";

/** Vercel’s app dir is read-only — keep a writable copy under /tmp when no Neon. */
const ON_VERCEL = Boolean(process.env.VERCEL);
const BUNDLE_DATA_DIR = path.join(process.cwd(), "data");
const DATA_DIR = ON_VERCEL
  ? path.join("/tmp", "pinsc-data")
  : BUNDLE_DATA_DIR;
const DATA_FILE = path.join(DATA_DIR, "reports.json");
const BUNDLE_SEED_FILE = path.join(BUNDLE_DATA_DIR, "reports.json");

/** Serialize writes so flood POSTs cannot corrupt the JSON file. */
let writeChain: Promise<unknown> = Promise.resolve();

function withWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = writeChain.then(fn, fn);
  writeChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function ensureFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    let seed = JSON.stringify(SEED_REPORTS, null, 2);
    if (ON_VERCEL) {
      try {
        seed = await fs.readFile(BUNDLE_SEED_FILE, "utf8");
      } catch {
        /* use in-code seed */
      }
    }
    await fs.writeFile(DATA_FILE, seed, "utf8");
  }
}

async function readAll(): Promise<Report[]> {
  await ensureFile();
  const raw = await fs.readFile(DATA_FILE, "utf8");
  if (raw.length > 40_000_000) {
    throw new Error("Report store is too large");
  }
  const parsed = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map(normalizeReport)
    .filter((r): r is Report => r !== null);
}

function pruneStaleUtilityPins(reports: Report[], now = Date.now()): Report[] {
  return reports.filter((r) => {
    if (!serviceHasPinDecay(r.service)) return true;
    const age = now - new Date(r.createdAt).getTime();
    return age < UTILITY_PURGE_AFTER_MS;
  });
}

export async function listReports(
  service?: ServiceId,
  options?: { includeExpired?: boolean },
): Promise<Report[]> {
  const now = Date.now();
  let reports = await readAll();
  const pruned = pruneStaleUtilityPins(reports, now);
  if (pruned.length !== reports.length) {
    void withWriteLock(async () => {
      const latest = await readAll();
      const next = pruneStaleUtilityPins(latest);
      if (next.length !== latest.length) {
        await fs.writeFile(DATA_FILE, JSON.stringify(next, null, 2), "utf8");
      }
    }).catch(() => undefined);
    reports = pruned;
  }

  const filtered = service
    ? reports.filter((r) => r.service === service)
    : reports;
  const scoped = options?.includeExpired
    ? filtered
    : filtered.filter((r) => isReportLive(r, now));

  return scoped.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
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
  const reports = await listReports();
  const counts: Record<ServiceId, number> = {
    water: 0,
    electricity: 0,
    traffic: 0,
    potholes: 0,
  };
  for (const report of reports) {
    if (report.service in counts) counts[report.service] += 1;
  }
  return counts;
}

export async function createReport(input: CreateReportInput): Promise<Report> {
  return withWriteLock(async () => {
    const reports = await readAll();

    if (reports.length >= SECURITY.maxReports) {
      const seeds = reports.filter((r) => r.id.startsWith("seed-"));
      const live = reports
        .filter((r) => !r.id.startsWith("seed-"))
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
      const keep = live.slice(0, SECURITY.maxReports - seeds.length - 1);
      reports.length = 0;
      reports.push(...seeds, ...keep);
    }

    if (reports.length >= SECURITY.maxReports) {
      throw new StoreFullError();
    }

    const report: Report = {
      id: crypto.randomUUID(),
      service: input.service,
      lat: input.lat,
      lng: input.lng,
      type: input.type,
      grade: input.grade,
      photoUrl: input.photoUrl ?? input.photoDataUrl,
      note: input.note?.trim() || undefined,
      contact: input.contact,
      createdAt: new Date().toISOString(),
      repostOf: input.repostOf,
    };

    reports.unshift(report);
    await fs.writeFile(DATA_FILE, JSON.stringify(reports, null, 2), "utf8");
    return report;
  });
}
