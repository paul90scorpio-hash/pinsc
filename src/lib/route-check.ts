import { haversineM } from "./grid-outages";
import { placeLabel } from "./open-places";
import { SERVICES, type ServiceId } from "./services";
import type { PublicReport, Report } from "./types";
import { toPublicReport } from "./types";

/** How close a pin must be to the path to count as “on the route”. */
export const ROUTE_CORRIDOR_M = 100;

export type LatLng = { lat: number; lng: number };

export type RouteHazard = {
  id: string;
  service: ServiceId;
  brand: string;
  grade: number;
  gradeLabel: string;
  type: string;
  note?: string;
  place: string;
  lat: number;
  lng: number;
  distanceFromRouteM: number;
  /** Rough metres along the drive from the start. */
  alongRouteM: number;
  severity: "blockage" | "caution" | "info";
};

export type RoutePlan = {
  geometry: [number, number][]; // [lat, lng] for Leaflet
  distanceM: number;
  durationSec: number;
  from: LatLng;
  to: LatLng;
  hazards: RouteHazard[];
  blockageCount: number;
  source: "osrm";
  attribution: string;
};

const OSRM_ATTRIBUTION =
  "Routing: OSRM (OpenStreetMap road data · public demo server)";

function pointToSegmentDistanceM(
  p: LatLng,
  a: LatLng,
  b: LatLng,
): number {
  // Equirectangular local projection for short segments.
  const x = ((p.lng - a.lng) * Math.PI) / 180;
  const y = ((p.lat - a.lat) * Math.PI) / 180;
  const dx = ((b.lng - a.lng) * Math.PI) / 180;
  const dy = ((b.lat - a.lat) * Math.PI) / 180;
  const latMid = (((a.lat + b.lat) / 2) * Math.PI) / 180;
  const mx = x * Math.cos(latMid);
  const mdx = dx * Math.cos(latMid);
  const len2 = mdx * mdx + dy * dy;
  let t = len2 === 0 ? 0 : (mx * mdx + y * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const closest = {
    lat: a.lat + t * (b.lat - a.lat),
    lng: a.lng + t * (b.lng - a.lng),
  };
  return haversineM(p, closest);
}

function distanceToPolylineM(
  p: LatLng,
  line: LatLng[],
): { distM: number; alongM: number } {
  let best = Infinity;
  let alongAtBest = 0;
  let walked = 0;

  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i];
    const b = line[i + 1];
    const segLen = haversineM(a, b);
    const d = pointToSegmentDistanceM(p, a, b);
    if (d < best) {
      best = d;
      // Approximate progress: start of segment + projection fraction.
      const ax = ((p.lng - a.lng) * Math.PI) / 180;
      const ay = ((p.lat - a.lat) * Math.PI) / 180;
      const dx = ((b.lng - a.lng) * Math.PI) / 180;
      const dy = ((b.lat - a.lat) * Math.PI) / 180;
      const latMid = (((a.lat + b.lat) / 2) * Math.PI) / 180;
      const mx = ax * Math.cos(latMid);
      const mdx = dx * Math.cos(latMid);
      const len2 = mdx * mdx + dy * dy;
      const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (mx * mdx + ay * dy) / len2));
      alongAtBest = walked + t * segLen;
    }
    walked += segLen;
  }

  return { distM: best, alongM: alongAtBest };
}

function hazardSeverity(
  service: ServiceId,
  grade: number,
): RouteHazard["severity"] {
  if (service === "traffic" && grade >= 3) return "blockage";
  if (service === "potholes" && grade >= 4) return "blockage";
  if (service === "water" && grade >= 4) return "caution";
  if (service === "electricity" && grade >= 4) return "caution";
  if (grade >= 3) return "caution";
  return "info";
}

export function findHazardsAlongRoute(
  line: LatLng[],
  reports: Array<PublicReport | Report>,
  corridorM = ROUTE_CORRIDOR_M,
): RouteHazard[] {
  const hazards: RouteHazard[] = [];

  for (const raw of reports) {
    const r = "hasContact" in raw ? raw : toPublicReport(raw as Report);
    const { distM, alongM } = distanceToPolylineM(
      { lat: r.lat, lng: r.lng },
      line,
    );
    if (distM > corridorM) continue;

    const cfg = SERVICES[r.service];
    hazards.push({
      id: r.id,
      service: r.service,
      brand: cfg.brand,
      grade: r.grade,
      gradeLabel: cfg.gradeLabels[r.grade],
      type: r.type,
      note: r.note,
      place: placeLabel(r.lat, r.lng),
      lat: r.lat,
      lng: r.lng,
      distanceFromRouteM: Math.round(distM),
      alongRouteM: Math.round(alongM),
      severity: hazardSeverity(r.service, r.grade),
    });
  }

  return hazards.sort((a, b) => {
    const rank = { blockage: 0, caution: 1, info: 2 };
    if (rank[a.severity] !== rank[b.severity]) {
      return rank[a.severity] - rank[b.severity];
    }
    return a.alongRouteM - b.alongRouteM;
  });
}

/**
 * Drive route via public OSRM demo (OSM roads).
 * https://project-osrm.org/ — not for heavy production; fine for PinSC civic demo.
 */
export async function fetchOsrmRoute(
  from: LatLng,
  to: LatLng,
): Promise<{
  geometry: LatLng[];
  distanceM: number;
  durationSec: number;
} | null> {
  const path = `${from.lng},${from.lat};${to.lng},${to.lat}`;
  const url = new URL(
    `https://router.project-osrm.org/route/v1/driving/${path}`,
  );
  url.searchParams.set("overview", "full");
  url.searchParams.set("geometries", "geojson");
  url.searchParams.set("steps", "false");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      code?: string;
      routes?: Array<{
        distance?: number;
        duration?: number;
        geometry?: { coordinates?: [number, number][] };
      }>;
    };
    if (data.code !== "Ok" || !data.routes?.[0]?.geometry?.coordinates) {
      return null;
    }
    const route = data.routes[0];
    const geometry = route.geometry!.coordinates!.map(([lng, lat]) => ({
      lat,
      lng,
    }));
    if (geometry.length < 2) return null;
    return {
      geometry,
      distanceM: route.distance ?? 0,
      durationSec: route.duration ?? 0,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function planRouteWithHazards(
  from: LatLng,
  to: LatLng,
  reports: Array<PublicReport | Report>,
): Promise<RoutePlan | null> {
  const routed = await fetchOsrmRoute(from, to);
  if (!routed) return null;

  const hazards = findHazardsAlongRoute(routed.geometry, reports);
  return {
    geometry: routed.geometry.map((p) => [p.lat, p.lng]),
    distanceM: routed.distanceM,
    durationSec: routed.durationSec,
    from,
    to,
    hazards,
    blockageCount: hazards.filter((h) => h.severity === "blockage").length,
    source: "osrm",
    attribution: OSRM_ATTRIBUTION,
  };
}

export function formatRouteDuration(sec: number): string {
  const mins = Math.round(sec / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function formatRouteDistance(m: number): string {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}
