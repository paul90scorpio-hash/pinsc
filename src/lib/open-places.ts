/**
 * Public place labels for PinSC.
 *
 * Primary: OpenStreetMap via Nominatim (© OSM contributors, ODbL)
 *   https://operations.osmfoundation.org/policies/nominatim/
 * Fallback: curated Seychelles landmarks (public geographic knowledge)
 *
 * No Google Maps / Places / Geocoding — those require billing.
 */

const USER_AGENT =
  "PinSC/1.0 (Seychelles civic reporting; public OSM Nominatim; no commercial scrape)";

/** Well-known Seychelles spots for plain-language locations (nearest match). */
const LANDMARKS: { name: string; lat: number; lng: number }[] = [
  { name: "Victoria", lat: -4.6191, lng: 55.4513 },
  { name: "Beau Vallon", lat: -4.6145, lng: 55.4278 },
  { name: "Anse Royale", lat: -4.7382, lng: 55.5201 },
  { name: "Roche Caiman", lat: -4.635, lng: 55.47 },
  { name: "Providence", lat: -4.65, lng: 55.48 },
  { name: "Anse Aux Pins", lat: -4.695, lng: 55.52 },
  { name: "Cascade", lat: -4.67, lng: 55.5 },
  { name: "Anse Boileau", lat: -4.705, lng: 55.485 },
  { name: "Takamaka", lat: -4.78, lng: 55.52 },
  { name: "Glacis", lat: -4.575, lng: 55.44 },
  { name: "Bel Ombre", lat: -4.61, lng: 55.41 },
  { name: "Praslin · Côte d'Or", lat: -4.32, lng: 55.72 },
  { name: "Praslin · Baie Ste Anne", lat: -4.35, lng: 55.77 },
  { name: "La Digue · La Passe", lat: -4.36, lng: 55.83 },
];

type CacheEntry = { label: string; at: number; source: "osm" | "landmark" };

const memory = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

let lastNominatimAt = 0;
let nominatimChain: Promise<void> = Promise.resolve();

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function cellKey(lat: number, lng: number): string {
  return `${lat.toFixed(3)},${lng.toFixed(3)}`;
}

/** Nearest landmark label (always available offline). */
export function approximatePlace(lat: number, lng: number): string {
  let best = LANDMARKS[0];
  let bestKm = distanceKm({ lat, lng }, best);

  for (let i = 1; i < LANDMARKS.length; i++) {
    const km = distanceKm({ lat, lng }, LANDMARKS[i]);
    if (km < bestKm) {
      best = LANDMARKS[i];
      bestKm = km;
    }
  }

  const coords = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  if (bestKm <= 1.2) return `near ${best.name} (${coords})`;
  if (bestKm <= 4) return `around ${best.name} area (${coords})`;
  return `at ${coords} (nearest known spot: ${best.name}, ~${bestKm.toFixed(1)} km)`;
}

function formatOsmLabel(
  address: Record<string, string> | undefined,
  displayName: string | undefined,
  lat: number,
  lng: number,
): string {
  if (!address && !displayName) return approximatePlace(lat, lng);

  const road =
    address?.road ||
    address?.pedestrian ||
    address?.path ||
    address?.neighbourhood;
  const suburb =
    address?.suburb ||
    address?.village ||
    address?.town ||
    address?.city_district ||
    address?.hamlet;
  const city = address?.city || address?.municipality || address?.county;
  const coords = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

  const parts = [road, suburb, city].filter(Boolean);
  if (parts.length > 0) {
    return `${parts.join(", ")} (${coords})`;
  }

  if (displayName) {
    const short = displayName.split(",").slice(0, 3).join(",").trim();
    return `${short} (${coords})`;
  }

  return approximatePlace(lat, lng);
}

async function nominatimSlot(): Promise<void> {
  nominatimChain = nominatimChain.then(async () => {
    const wait = Math.max(0, 1100 - (Date.now() - lastNominatimAt));
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastNominatimAt = Date.now();
  });
  await nominatimChain;
}

async function fetchNominatim(
  lat: number,
  lng: number,
): Promise<string | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  url.searchParams.set("format", "json");
  url.searchParams.set("zoom", "16");
  url.searchParams.set("addressdetails", "1");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);

  try {
    await nominatimSlot();
    const res = await fetch(url.toString(), {
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      display_name?: string;
      address?: Record<string, string>;
    };
    return formatOsmLabel(data.address, data.display_name, lat, lng);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Sync label: OSM cache if warm, else local public landmark list. */
export function placeLabel(lat: number, lng: number): string {
  const key = cellKey(lat, lng);
  const hit = memory.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.label;
  return approximatePlace(lat, lng);
}

/**
 * Warm cache from public OSM Nominatim for a few points.
 * Capped + rate-limited; landmark fallback always available.
 */
export async function warmPlaceCache(
  points: Array<{ lat: number; lng: number }>,
  options?: { maxFetches?: number },
): Promise<void> {
  const maxFetches = options?.maxFetches ?? 4;
  const seen = new Set<string>();
  let fetches = 0;

  for (const p of points) {
    if (fetches >= maxFetches) break;
    const key = cellKey(p.lat, p.lng);
    if (seen.has(key)) continue;
    seen.add(key);

    const hit = memory.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS && hit.source === "osm") {
      continue;
    }

    const label = await fetchNominatim(p.lat, p.lng);
    if (label) {
      memory.set(key, { label, at: Date.now(), source: "osm" });
      fetches += 1;
    } else {
      memory.set(key, {
        label: approximatePlace(p.lat, p.lng),
        at: Date.now(),
        source: "landmark",
      });
    }
  }
}

export const OPEN_PLACES_ATTRIBUTION =
  "Place names: © OpenStreetMap contributors (ODbL) via Nominatim; local Seychelles landmarks as fallback.";
