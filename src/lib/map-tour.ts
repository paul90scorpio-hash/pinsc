import {
  formatOpenDuration,
  formatPinnedWhen,
  summarizePin,
} from "./map-briefing";
import { placeLabel, warmPlaceCache } from "./open-places";
import { hoursRemaining, serviceHasPinDecay } from "./pin-lifetime";
import { SERVICES, type ServiceId } from "./services";
import type { PublicReport, Report } from "./types";
import { toPublicReport } from "./types";

export type MapTourStop = {
  id: string;
  lat: number;
  lng: number;
  brand: string;
  service: ServiceId;
  title: string;
  subtitle: string;
  place: string;
  note?: string;
  pinnedAt: string;
  openFor: string;
  hoursLeft?: string;
  /** Short line shown on the floating card while the map flies here. */
  narrator: string;
};

const MAX_TOUR_STOPS = 6;

/** True when the user is asking to see live issues (any PinSC portal). */
export function wantsMapTour(message: string): boolean {
  const lower = message.toLowerCase();
  return /where|map|pin|pins|issue|issues|event|events|outage|leak|leaks|report|reports|open|live|happen|going on|status|how long|location|area|grid|blackout|traffic|jam|pothole|potholes|water|power|electric|dilo|kouran|couran|lari|trou|troue|spark|pipe|burst|hole|show me|take me|fly|tour|walk|see them|what's on|whats on|what is on/.test(
    lower,
  );
}

export function buildMapTour(
  reports: Array<PublicReport | Report>,
  service?: ServiceId,
  now = Date.now(),
): MapTourStop[] {
  const scoped = service
    ? reports.filter((r) => r.service === service)
    : reports;

  const sorted = [...scoped].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return sorted.slice(0, MAX_TOUR_STOPS).map((raw, index) => {
    const report =
      "hasContact" in raw ? raw : toPublicReport(raw as Report);
    const s = summarizePin(report, now);
    const left = hoursRemaining(report, now);
    const hoursLeft =
      serviceHasPinDecay(report.service) && left != null
        ? `~${Math.max(1, Math.ceil(left))}h left on map`
        : undefined;

    const placeShort = placeLabel(report.lat, report.lng).replace(
      /\s*\([^)]*\)\s*$/,
      "",
    );

    return {
      id: report.id,
      lat: report.lat,
      lng: report.lng,
      brand: s.brand,
      service: report.service,
      title: `${s.type === "street" ? "Street" : "Residence"} · Grade ${s.grade}`,
      subtitle: s.gradeLabel,
      place: s.place,
      note: s.note,
      pinnedAt: s.pinnedAt,
      openFor: s.openFor,
      hoursLeft,
      narrator:
        index === 0
          ? `First stop — ${s.brand} ${placeShort}. ${s.gradeLabel}, open for ${formatOpenDuration(report.createdAt, now)}.`
          : `Next — ${placeShort}. ${s.gradeLabel}, pinned ${formatPinnedWhen(report.createdAt)}.`,
    };
  });
}

export function tourIntroLine(
  stops: MapTourStop[],
  service?: ServiceId,
): string {
  if (stops.length === 0) {
    const brand = service ? SERVICES[service].brand : "PinSC";
    return `The live ${brand} map is clear right now — no open pins to fly to.`;
  }
  const brand = service ? SERVICES[service].brand : "PinSC";
  return `I'll walk you through ${stops.length} open ${brand} pin${stops.length === 1 ? "" : "s"} on the map — tap Next when you want the next pin.`;
}

/** Build tour after warming public OSM place names for the stops. */
export async function buildMapTourEnriched(
  reports: Array<PublicReport | Report>,
  service?: ServiceId,
): Promise<MapTourStop[]> {
  const draft = buildMapTour(reports, service);
  await warmPlaceCache(
    draft.map((s) => ({ lat: s.lat, lng: s.lng })),
    { maxFetches: 4 },
  );
  return buildMapTour(reports, service);
}
