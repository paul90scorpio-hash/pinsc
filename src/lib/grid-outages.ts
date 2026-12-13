import type { PublicReport } from "./types";

/** More than 2 pins in one area → treat as a grid down. */
export const GRID_OUTAGE_MIN_PINS = 3;

/**
 * Pins within this distance (metres) of each other merge into one area.
 * ~600 m is a neighbourhood / LV feeder scale for Seychelles villages.
 */
export const GRID_CLUSTER_LINK_M = 600;

/** Extra padding around the outermost pin when claiming the circle. */
const CLAIM_PADDING_M = 90;

export type GridOutage = {
  id: string;
  center: { lat: number; lng: number };
  /** Claimed radius in metres (covers all pins + padding). */
  radiusM: number;
  reportIds: string[];
  count: number;
  maxGrade: PublicReport["grade"];
};

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Great-circle distance in metres. */
export function haversineM(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Detect grid-down zones from electricity reports.
 * Rule: a connected group of pins (each within GRID_CLUSTER_LINK_M of another)
 * with more than 2 reports is claimed as one grid outage area.
 */
export function detectGridOutages(
  reports: PublicReport[],
  options?: { minPins?: number; linkM?: number },
): GridOutage[] {
  const minPins = options?.minPins ?? GRID_OUTAGE_MIN_PINS;
  const linkM = options?.linkM ?? GRID_CLUSTER_LINK_M;

  const pins = reports.filter((r) => r.service === "electricity");
  if (pins.length < minPins) return [];

  const n = pins.length;
  const parent = Array.from({ length: n }, (_, i) => i);

  function find(i: number): number {
    let p = i;
    while (parent[p] !== p) p = parent[p];
    let x = i;
    while (parent[x] !== p) {
      const next = parent[x];
      parent[x] = p;
      x = next;
    }
    return p;
  }

  function union(i: number, j: number) {
    const a = find(i);
    const b = find(j);
    if (a !== b) parent[b] = a;
  }

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (haversineM(pins[i], pins[j]) <= linkM) union(i, j);
    }
  }

  const groups = new Map<number, PublicReport[]>();
  for (let i = 0; i < n; i++) {
    const root = find(i);
    const list = groups.get(root) ?? [];
    list.push(pins[i]);
    groups.set(root, list);
  }

  const outages: GridOutage[] = [];

  for (const group of groups.values()) {
    if (group.length < minPins) continue;

    const center = {
      lat: group.reduce((s, r) => s + r.lat, 0) / group.length,
      lng: group.reduce((s, r) => s + r.lng, 0) / group.length,
    };

    let maxDist = 0;
    let maxGrade: PublicReport["grade"] = 1;
    for (const r of group) {
      maxDist = Math.max(maxDist, haversineM(center, r));
      if (r.grade > maxGrade) maxGrade = r.grade;
    }

    const sortedIds = [...group.map((r) => r.id)].sort();
    outages.push({
      id: `grid-${sortedIds[0]}`,
      center,
      radiusM: Math.max(120, maxDist + CLAIM_PADDING_M),
      reportIds: sortedIds,
      count: group.length,
      maxGrade,
    });
  }

  return outages.sort((a, b) => b.count - a.count);
}
