import { detectGridOutages } from "./grid-outages";
import {
  approximatePlace,
  placeLabel,
  warmPlaceCache,
} from "./open-places";
import {
  fetchOpenWeather,
  formatWeatherBriefing,
} from "./open-weather";
import { hoursRemaining, serviceHasPinDecay } from "./pin-lifetime";
import { SERVICES, type ServiceId } from "./services";
import type { PublicReport, Report } from "./types";
import { toPublicReport } from "./types";

export { approximatePlace } from "./open-places";

const MAX_PINS_IN_BRIEF = 25;

/** Human age: "12 minutes", "3 hours", "2 days". */
export function formatOpenDuration(fromIso: string, now = Date.now()): string {
  const ms = Math.max(0, now - new Date(fromIso).getTime());
  const mins = Math.floor(ms / 60_000);
  if (mins < 1) return "less than a minute";
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"}`;
  const hours = Math.floor(mins / 60);
  if (hours < 48) {
    const rem = mins % 60;
    if (hours < 24 && rem > 0) {
      return `${hours} hour${hours === 1 ? "" : "s"} ${rem} min`;
    }
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
}

export function formatPinnedWhen(fromIso: string): string {
  try {
    return new Date(fromIso).toLocaleString("en-GB", {
      timeZone: "Indian/Mahe",
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return fromIso;
  }
}

export type MapPinSummary = {
  brand: string;
  service: ServiceId;
  type: string;
  grade: number;
  gradeLabel: string;
  place: string;
  note?: string;
  pinnedAt: string;
  openFor: string;
  createdAt: string;
};

export function summarizePin(
  report: PublicReport | Report,
  now = Date.now(),
): MapPinSummary {
  const publicReport =
    "hasContact" in report ? report : toPublicReport(report as Report);
  const cfg = SERVICES[publicReport.service];
  return {
    brand: cfg.brand,
    service: publicReport.service,
    type: publicReport.type,
    grade: publicReport.grade,
    gradeLabel: cfg.gradeLabels[publicReport.grade],
    place: placeLabel(publicReport.lat, publicReport.lng),
    note: publicReport.note,
    pinnedAt: formatPinnedWhen(publicReport.createdAt),
    openFor: formatOpenDuration(publicReport.createdAt, now),
    createdAt: publicReport.createdAt,
  };
}

/**
 * Compact LIVE MAP text for the AI / tip fallback.
 * Never includes residence contact details.
 */
export function buildMapBriefing(
  reports: Array<PublicReport | Report>,
  service?: ServiceId,
  now = Date.now(),
  extras?: { weatherBlock?: string },
): string {
  const scoped = service
    ? reports.filter((r) => r.service === service)
    : reports;

  const sorted = [...scoped].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  const slice = sorted.slice(0, MAX_PINS_IN_BRIEF);
  const nowLabel = formatPinnedWhen(new Date(now).toISOString());

  const header: string[] = [];
  if (extras?.weatherBlock) {
    header.push(extras.weatherBlock, "");
  }

  if (slice.length === 0) {
    const label = service ? SERVICES[service].brand : "PinSC";
    return [
      ...header,
      `LIVE MAP STATUS (Seychelles time ≈ ${nowLabel})`,
      `No open community pins on ${label} right now.`,
      "If the user asks where issues are, say the map is clear for that service and they can still pin a new report.",
      "",
      "PUBLIC DATA: place names from OpenStreetMap (ODbL) when cached, else local landmarks; weather from Open-Meteo.",
    ].join("\n");
  }

  const lines: string[] = [
    ...header,
    `LIVE MAP STATUS (Seychelles time ≈ ${nowLabel})`,
    `Open pins shown: ${slice.length}${sorted.length > slice.length ? ` of ${sorted.length}` : ""}.`,
    "Use ONLY these pins when answering where / when / how long. Do not invent other locations.",
    "",
  ];

  slice.forEach((report, i) => {
    const s = summarizePin(report, now);
    const left = hoursRemaining(report, now);
    const decay =
      serviceHasPinDecay(report.service) && left != null
        ? ` · ~${Math.max(1, Math.ceil(left))}h left before 24h decay`
        : "";
    lines.push(
      `${i + 1}. ${s.brand} · ${s.type} · grade ${s.grade} (${s.gradeLabel})`,
      `   Location: ${s.place}`,
      `   Pinned: ${s.pinnedAt} · Open for: ${s.openFor}${decay}`,
      s.note ? `   Note: ${s.note}` : "   Note: (none)",
      "",
    );
  });

  if (service === "electricity" || !service) {
    const power = (
      service
        ? slice
        : slice.filter((r) => r.service === "electricity")
    ).map((r) => ("hasContact" in r ? r : toPublicReport(r as Report)));
    const grids = detectGridOutages(power);
    if (grids.length > 0) {
      lines.push("GRID CLAIMS (Couran · 3+ pins in one area):");
      for (const g of grids) {
        lines.push(
          ` · Zone near ${placeLabel(g.center.lat, g.center.lng)} — ${g.count} pins, claimed radius ~${Math.round(g.radiusM)} m, highest grade ${g.maxGrade}`,
        );
      }
      lines.push("");
    }
  }

  lines.push(
    "PUBLIC DATA: places © OpenStreetMap (ODbL) via Nominatim when available; weather Open-Meteo. No Google Maps APIs.",
  );

  return lines.join("\n").trim();
}

/**
 * Warm public OSM place cache + Open-Meteo, then build the briefing.
 * Safe for Ask PinSC latency (few Nominatim calls, rate-limited).
 */
export async function buildEnrichedMapBriefing(
  reports: Array<PublicReport | Report>,
  service?: ServiceId,
): Promise<string> {
  const scoped = service
    ? reports.filter((r) => r.service === service)
    : reports;
  const sample = [...scoped]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 6);

  const center =
    sample.length > 0
      ? {
          lat: sample.reduce((s, r) => s + r.lat, 0) / sample.length,
          lng: sample.reduce((s, r) => s + r.lng, 0) / sample.length,
        }
      : { lat: -4.62, lng: 55.45 };

  const [, weather] = await Promise.all([
    warmPlaceCache(sample, { maxFetches: 4 }),
    fetchOpenWeather(center.lat, center.lng),
  ]);

  return buildMapBriefing(reports, service, Date.now(), {
    weatherBlock: formatWeatherBriefing(weather),
  });
}

/** Tip-mode answer when the user asks about live map issues. */
export function mapAwareFallbackReply(
  briefing: string,
  service: ServiceId | undefined,
  message: string,
): string | null {
  const lower = message.toLowerCase();
  const asksMap =
    /where|map|pin|issue|outage|leak|report|open|live|happen|going on|status|how long|when|location|area|grid|blackout|traffic|pothole|weather|rain/.test(
      lower,
    );
  if (!asksMap) return null;

  if (/No open community pins/.test(briefing)) {
    const brand = service ? SERVICES[service].brand : "PinSC";
    const weatherLine = briefing.match(/Current near map area: ([^\n.]+)/)?.[1];
    return [
      `Looking at the live ${brand} map right now: there are no open community pins.`,
      weatherLine ? `Local weather (Open-Meteo): ${weatherLine}.` : "",
      "You can still tap Report to add one. For water or power faults also call PUC 4678910.",
    ]
      .filter(Boolean)
      .join(" ");
  }

  const summaries = briefing.match(
    /\d+\. .+\n\s+Location: .+\n\s+Pinned: .+/g,
  );
  if (!summaries?.length) return null;

  const brand = service ? SERVICES[service].brand : "PinSC";
  const n = summaries.length;
  const weatherLine = briefing.match(/Current near map area: ([^\n.]+)/)?.[1];

  return [
    `There ${n === 1 ? "is" : "are"} ${n} open pin${n === 1 ? "" : "s"} on the live ${brand} map.`,
    weatherLine ? `Weather nearby (public Open-Meteo): ${weatherLine}.` : "",
    "I'll fly you there with a floating card for each — place, grade, when it was pinned, and how long it's been open. Tap Next to move on.",
    service === "electricity" || /grid|power|electric/.test(lower)
      ? briefing.includes("GRID CLAIMS")
        ? "Couran has also claimed at least one grid-down zone (3+ pins in one area)."
        : ""
      : "",
    "Times are Seychelles local. For crews call PUC 4678910 (water/power).",
  ]
    .filter(Boolean)
    .join(" ");
}
