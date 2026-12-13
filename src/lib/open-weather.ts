/**
 * Public weather context from Open-Meteo (free, no API key).
 * https://open-meteo.com/en/docs
 * License: free non-commercial / open use under their terms;
 * weather models are public meteorological data.
 */

export type OpenWeatherSnapshot = {
  lat: number;
  lng: number;
  temperatureC: number | null;
  precipitationMm: number | null;
  windKmh: number | null;
  weatherCode: number | null;
  summary: string;
  fetchedAt: string;
};

const cache = new Map<
  string,
  { snap: OpenWeatherSnapshot; at: number }
>();
const CACHE_TTL_MS = 15 * 60 * 1000;

function cellKey(lat: number, lng: number): string {
  return `${lat.toFixed(2)},${lng.toFixed(2)}`;
}

function weatherCodeLabel(code: number | null): string {
  if (code == null) return "conditions unknown";
  if (code === 0) return "clear";
  if (code <= 3) return "partly cloudy";
  if (code <= 48) return "foggy / hazy";
  if (code <= 57) return "drizzle";
  if (code <= 67) return "rain";
  if (code <= 77) return "wintry mix";
  if (code <= 82) return "rain showers";
  if (code <= 86) return "snow showers";
  if (code <= 99) return "thunderstorm";
  return `weather code ${code}`;
}

function buildSummary(snap: Omit<OpenWeatherSnapshot, "summary" | "fetchedAt">): string {
  const bits: string[] = [];
  bits.push(weatherCodeLabel(snap.weatherCode));
  if (snap.temperatureC != null) {
    bits.push(`${Math.round(snap.temperatureC)}°C`);
  }
  if (snap.precipitationMm != null && snap.precipitationMm > 0) {
    bits.push(`${snap.precipitationMm.toFixed(1)} mm precip now`);
  } else {
    bits.push("no rain in current reading");
  }
  if (snap.windKmh != null) {
    bits.push(`wind ~${Math.round(snap.windKmh)} km/h`);
  }
  return bits.join(" · ");
}

/** Fetch current weather near a point (defaults toward Victoria, Mahé). */
export async function fetchOpenWeather(
  lat = -4.62,
  lng = 55.45,
): Promise<OpenWeatherSnapshot | null> {
  const key = cellKey(lat, lng);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.snap;

  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lng));
  url.searchParams.set(
    "current",
    "temperature_2m,precipitation,weather_code,wind_speed_10m",
  );
  url.searchParams.set("wind_speed_unit", "kmh");
  url.searchParams.set("timezone", "Indian/Mahe");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);

  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        precipitation?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
    };
    const current = data.current;
    if (!current) return null;

    const base = {
      lat,
      lng,
      temperatureC:
        typeof current.temperature_2m === "number"
          ? current.temperature_2m
          : null,
      precipitationMm:
        typeof current.precipitation === "number"
          ? current.precipitation
          : null,
      windKmh:
        typeof current.wind_speed_10m === "number"
          ? current.wind_speed_10m
          : null,
      weatherCode:
        typeof current.weather_code === "number"
          ? current.weather_code
          : null,
    };

    const snap: OpenWeatherSnapshot = {
      ...base,
      summary: buildSummary(base),
      fetchedAt: new Date().toISOString(),
    };
    cache.set(key, { snap, at: Date.now() });
    return snap;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** One-line block for Ask PinSC system briefing. */
export function formatWeatherBriefing(
  snap: OpenWeatherSnapshot | null,
): string {
  if (!snap) {
    return "OPEN WEATHER (Open-Meteo): unavailable right now.";
  }
  return [
    "OPEN WEATHER (Open-Meteo · public forecast API, Indian/Mahe):",
    `Current near map area: ${snap.summary}.`,
    "Use only as soft context (e.g. rain may worsen leaks/potholes). Do not invent official weather warnings.",
  ].join("\n");
}

export const OPEN_WEATHER_ATTRIBUTION =
  "Weather: Open-Meteo open forecast API (public meteorological models).";
