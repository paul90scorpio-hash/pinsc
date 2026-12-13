import { NextResponse } from "next/server";
import {
  formatRouteDistance,
  formatRouteDuration,
  planRouteWithHazards,
  type LatLng,
} from "@/lib/route-check";
import { rateLimit } from "@/lib/rate-limit";
import {
  SECURITY,
  clientIp,
  inSeychelles,
  isFiniteCoord,
  securityHeaders,
} from "@/lib/security";
import { listReports } from "@/lib/store";
import { warmPlaceCache } from "@/lib/open-places";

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
    { error: "Too many route requests — try again shortly" },
    { status: 429 },
  );
  res.headers.set("Retry-After", String(retryAfterSec));
  return res;
}

function parsePoint(value: unknown): LatLng | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { lat, lng } = value as Record<string, unknown>;
  if (!isFiniteCoord(lat) || !isFiniteCoord(lng)) return null;
  return { lat, lng };
}

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limited = await rateLimit(`route:${ip}`, 12, SECURITY.helpWindowMs);
  if (!limited.ok) return tooMany(limited.retryAfterSec);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "Invalid body" }, { status: 400 });
  }

  const { from: fromRaw, to: toRaw } = body as Record<string, unknown>;
  const from = parsePoint(fromRaw);
  const to = parsePoint(toRaw);

  if (!from || !to) {
    return json({ error: "from and to lat/lng required" }, { status: 400 });
  }
  if (!inSeychelles(from.lat, from.lng) || !inSeychelles(to.lat, to.lng)) {
    return json({ error: "Route must stay in Seychelles" }, { status: 400 });
  }

  try {
    // Scan all live PinSC tags along the corridor (traffic blockages + others).
    const reports = await listReports();

    const plan = await planRouteWithHazards(from, to, reports);
    if (!plan) {
      return json(
        {
          error:
            "Could not build a drive route (OSRM). Try points closer to a road.",
        },
        { status: 502 },
      );
    }

    await warmPlaceCache(
      plan.hazards.map((h) => ({ lat: h.lat, lng: h.lng })),
      { maxFetches: 4 },
    );

    // Refresh place labels after cache warm.
    const { placeLabel } = await import("@/lib/open-places");
    const hazards = plan.hazards.map((h) => ({
      ...h,
      place: placeLabel(h.lat, h.lng),
    }));

    return json({
      ...plan,
      hazards,
      distanceLabel: formatRouteDistance(plan.distanceM),
      durationLabel: formatRouteDuration(plan.durationSec),
      summary:
        hazards.length === 0
          ? "No PinSC tags on this path right now."
          : `${plan.blockageCount} blockage-level · ${hazards.length} tag${hazards.length === 1 ? "" : "s"} within ~100 m of the route.`,
    });
  } catch {
    return json({ error: "Route check failed" }, { status: 503 });
  }
}
