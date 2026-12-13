"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
import { HelpSheet } from "@/components/HelpSheet";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/components/LanguageProvider";
import { PinTourOverlay } from "@/components/PinTourOverlay";
import { ReportSheet } from "@/components/ReportSheet";
import {
  RouteResultsSheet,
  type RouteResultView,
} from "@/components/RouteResultsSheet";
import { ServiceSwitcher } from "@/components/ServiceSwitcher";
import { GpsError, readDeviceGps } from "@/lib/geolocation";
import { detectGridOutages } from "@/lib/grid-outages";
import type { MapTourStop } from "@/lib/map-tour";
import { serviceHasPinDecay } from "@/lib/pin-lifetime";
import type { RouteHazard } from "@/lib/route-check";
import type { ServiceConfig } from "@/lib/services";
import type { PublicReport } from "@/lib/types";
import type { RouteOverlay } from "@/components/MapView";

const MapView = dynamic(
  () => import("@/components/MapView").then((m) => m.MapView),
  {
    ssr: false,
    loading: () => <div className="map-loading">Loading map…</div>,
  },
);

type DraftPin = {
  lat: number;
  lng: number;
  source: "gps" | "map";
  accuracyM?: number | null;
};

export function LiveMapApp({ service }: { service: ServiceConfig }) {
  const { t, format } = useLanguage();
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [picking, setPicking] = useState(false);
  const [locating, setLocating] = useState(false);
  const [draftPin, setDraftPin] = useState<DraftPin | null>(null);
  const [focus, setFocus] = useState<{
    lat: number;
    lng: number;
    key?: string;
  } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [locateHint, setLocateHint] = useState<string | null>(null);
  /** Ask sheet: open on wide screens only so phones keep the map clear. */
  const [askOpen, setAskOpen] = useState(false);
  const [tourStops, setTourStops] = useState<MapTourStop[]>([]);
  const [tourIndex, setTourIndex] = useState(0);
  /** null | picking-from | picking-to | ready */
  const [routeMode, setRouteMode] = useState<
    null | "from" | "to" | "loading"
  >(null);
  const [routeFrom, setRouteFrom] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [routeOverlay, setRouteOverlay] = useState<RouteOverlay | null>(null);
  const [routeResult, setRouteResult] = useState<RouteResultView | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [showRouteSheet, setShowRouteSheet] = useState(false);

  const gridOutages = useMemo(
    () =>
      service.id === "electricity" ? detectGridOutages(reports) : [],
    [service.id, reports],
  );

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/reports?service=${service.id}`);
      if (!res.ok) throw new Error("Could not load reports");
      const data = (await res.json()) as PublicReport[];
      setReports(data);
      setLoadError(null);
    } catch {
      setLoadError(t.map.loadError);
    }
  }, [service.id, t.map.loadError]);

  useEffect(() => {
    void refresh();
    // Floor at 30s to keep API load sane under many concurrent map viewers.
    const id = window.setInterval(() => void refresh(), 30_000);
    return () => window.clearInterval(id);
  }, [refresh]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 720px)");
    if (mq.matches) setAskOpen(true);
  }, []);

  function cancelPick() {
    setPicking(false);
    setLocating(false);
    setDraftPin(null);
    setLocateHint(null);
  }

  function clearRoute() {
    setRouteMode(null);
    setRouteFrom(null);
    setRouteOverlay(null);
    setRouteResult(null);
    setRouteError(null);
    setShowRouteSheet(false);
    setPicking(false);
  }

  async function runRouteCheck(
    from: { lat: number; lng: number },
    to: { lat: number; lng: number },
  ) {
    setRouteMode("loading");
    setRouteError(null);
    setAskOpen(false);
    try {
      const res = await fetch("/api/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from, to }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        geometry?: [number, number][];
        from?: { lat: number; lng: number };
        to?: { lat: number; lng: number };
        hazards?: RouteHazard[];
        distanceLabel?: string;
        durationLabel?: string;
        summary?: string;
        blockageCount?: number;
        attribution?: string;
      } | null;
      if (!res.ok || !data?.geometry || !data.from || !data.to) {
        throw new Error(data?.error || "Could not build route");
      }
      const hazards = data.hazards ?? [];
      setRouteOverlay({
        geometry: data.geometry,
        from: data.from,
        to: data.to,
        hazardIds: hazards.map((h) => h.id),
      });
      setRouteResult({
        distanceLabel: data.distanceLabel || "—",
        durationLabel: data.durationLabel || "—",
        summary: data.summary || "",
        blockageCount: data.blockageCount ?? 0,
        hazards,
        attribution: data.attribution || "Routing: OSRM (OSM)",
      });
      setShowRouteSheet(true);
      setRouteMode(null);
      setPicking(false);
    } catch (err) {
      setRouteMode(null);
      setPicking(false);
      setRouteError(err instanceof Error ? err.message : "Route failed");
    }
  }

  function openFromMap(lat: number, lng: number) {
    if (routeMode === "from") {
      setRouteFrom({ lat, lng });
      setFocus({ lat, lng, key: "route-from" });
      setRouteMode("to");
      setLocateHint("Tap the map for your destination (B)");
      return;
    }
    if (routeMode === "to") {
      const from = routeFrom;
      setPicking(false);
      setLocateHint(null);
      if (!from) {
        setRouteMode("from");
        setLocateHint("Tap the map for your start (A)");
        setPicking(true);
        return;
      }
      void runRouteCheck(from, { lat, lng });
      return;
    }

    setDraftPin({ lat, lng, source: "map" });
    setPicking(false);
    setLocating(false);
    setLocateHint(null);
  }

  async function startRoute() {
    setAskOpen(false);
    setDraftPin(null);
    setTourStops([]);
    setRouteError(null);
    setRouteResult(null);
    setRouteOverlay(null);
    setShowRouteSheet(false);
    setRouteFrom(null);
    setLocateHint("Tap the map for your start (A) — or use GPS if offered");
    setRouteMode("from");

    try {
      const fix = await readDeviceGps();
      setRouteFrom({ lat: fix.lat, lng: fix.lng });
      setFocus({ lat: fix.lat, lng: fix.lng, key: "route-from-gps" });
      setRouteMode("to");
      setLocateHint("Start set from GPS · tap the map for destination (B)");
      setPicking(true);
    } catch {
      setPicking(true);
      setLocateHint("Tap the map for your start (A)");
    }
  }

  async function startReport() {
    setAskOpen(false);
    setDraftPin(null);
    setLocateHint(null);
    clearRoute();

    if (!service.locateByGps) {
      setPicking(true);
      return;
    }

    setLocating(true);
    try {
      const fix = await readDeviceGps();
      setFocus({ lat: fix.lat, lng: fix.lng });
      setDraftPin({
        lat: fix.lat,
        lng: fix.lng,
        source: "gps",
        accuracyM: fix.accuracyM,
      });
      setLocating(false);
    } catch (err) {
      setLocating(false);
      setPicking(true);
      const message =
        err instanceof GpsError
          ? err.message
          : t.map.gpsFallback;
      setLocateHint(message);
    }
  }

  const routing = routeMode != null;
  const waiting = picking || locating || routing;
  const touring = tourStops.length > 0;
  const tourStop = touring ? tourStops[tourIndex] : null;

  const startTour = useCallback((stops: MapTourStop[]) => {
    if (stops.length === 0) return;
    setAskOpen(false);
    setDraftPin(null);
    setPicking(false);
    setTourStops(stops);
    setTourIndex(0);
    const first = stops[0];
    setFocus({ lat: first.lat, lng: first.lng, key: first.id });
  }, []);

  const endTour = useCallback(() => {
    setTourStops([]);
    setTourIndex(0);
  }, []);

  const tourNext = useCallback(() => {
    setTourIndex((i) => {
      const next = i + 1;
      if (next >= tourStops.length) {
        setTourStops([]);
        return 0;
      }
      const stop = tourStops[next];
      if (stop) {
        setFocus({ lat: stop.lat, lng: stop.lng, key: stop.id });
      }
      return next;
    });
  }, [tourStops]);

  const tourPrev = useCallback(() => {
    setTourIndex((i) => {
      const prev = Math.max(0, i - 1);
      const stop = tourStops[prev];
      if (stop) {
        setFocus({ lat: stop.lat, lng: stop.lng, key: stop.id });
      }
      return prev;
    });
  }, [tourStops]);

  return (
    <div
      className="app-shell"
      style={
        {
          "--service-accent": service.accent,
        } as CSSProperties
      }
    >
      <div className="map-stage">
        <MapView
          service={service}
          reports={reports}
          picking={picking && !touring && routeMode !== "loading"}
          focus={focus}
          highlightId={tourStop?.id ?? null}
          route={routeOverlay}
          onPickLocation={openFromMap}
        />
        <div className="map-wash" aria-hidden />
      </div>

      <header className="brand-bar">
        <div className="brand-bar__title">
          <Link href="/" className="hub-back">
            PinSC
          </Link>
          <p className="brand">{service.brand}</p>
          <p className="tagline">{service.tagline} · Seychelles</p>
        </div>
        <div className="brand-bar__actions">
          <LanguageSwitcher />
          <button
            type="button"
            className="ask-chip ask-chip--bar"
            onClick={() => setAskOpen(true)}
          >
            <span className="ask-chip__full">
              {format(t.map.askChip, { brand: service.brand })}
            </span>
            <span className="ask-chip__short">Ask</span>
          </button>
          {service.hotline ? (
            <a className="puc-chip" href={`tel:${service.hotline.tel}`}>
              <span className="puc-chip__full">{service.hotline.label}</span>
              <span className="puc-chip__short">PUC</span>
            </a>
          ) : (
            <Link className="puc-chip" href="/">
              {t.common.allServices}
            </Link>
          )}
          <Link href="/legal" className="legal-chip">
            {t.legal.navLabel}
          </Link>
        </div>
      </header>

      <div className="switcher-wrap">
        <ServiceSwitcher active={service.id} />
      </div>

      <div className="hud">
        {loadError ? <p className="hud-error">{loadError}</p> : null}
        <p className="hud-count">
          {format(t.common.openCount, { count: reports.length })}
          {serviceHasPinDecay(service.id) ? (
            <>
              {" · "}
              <span className="hud-decay">{t.map.decayHint}</span>
            </>
          ) : null}
          {gridOutages.length > 0 ? (
            <>
              {" · "}
              <span className="hud-grid">
                {format(t.map.gridClaimed, { count: gridOutages.length })}
              </span>
            </>
          ) : null}
        </p>
        <p className="hud-attrib" title="Public data only — no Google Maps APIs">
          Places OSM · Weather Open-Meteo · Route OSRM · Imagery Esri
          {" · "}
          <Link href="/legal" className="hud-legal">
            {t.legal.navLabel}
          </Link>
        </p>

        {routeError ? <p className="hud-error">{routeError}</p> : null}

        {!touring && waiting ? (
          <div className="pick-banner">
            <p>
              {routeMode === "loading"
                ? "Building route & checking PinSC tags…"
                : locating
                  ? t.map.readingGps
                  : locateHint
                    ? locateHint
                    : service.locateByGps
                      ? t.map.pickJam
                      : t.map.pickIssue}
            </p>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => {
                if (routing) clearRoute();
                else cancelPick();
              }}
            >
              {t.common.cancel}
            </button>
          </div>
        ) : null}
        {!touring && !waiting ? (
          <div className="hud-actions">
            <button
              type="button"
              className="ghost-btn route-fab"
              onClick={() => void startRoute()}
            >
              Route
            </button>
            {routeOverlay ? (
              <button
                type="button"
                className="ghost-btn route-fab"
                onClick={() => setShowRouteSheet(true)}
              >
                Tags on route
                {routeResult && routeResult.hazards.length > 0
                  ? ` (${routeResult.hazards.length})`
                  : ""}
              </button>
            ) : null}
            <button
              type="button"
              className="primary-btn fab"
              onClick={() => void startReport()}
              style={{
                background: `linear-gradient(135deg, ${service.accent}, #0b3d4a)`,
              }}
            >
              {service.locateByGps ? t.common.reportHere : t.common.report}
          </button>
          </div>
        ) : null}
      </div>

      {draftPin ? (
        <div className="sheet-backdrop">
          <ReportSheet
            service={service}
            lat={draftPin.lat}
            lng={draftPin.lng}
            locationSource={draftPin.source}
            accuracyM={draftPin.accuracyM}
            onClose={cancelPick}
            onCreated={(report) => {
              setReports((prev) => [report, ...prev]);
              setDraftPin(null);
              setFocus({ lat: report.lat, lng: report.lng });
            }}
          />
        </div>
      ) : null}

      {askOpen && !draftPin && !touring && !routing ? (
        <HelpSheet
          service={service.id}
          onClose={() => setAskOpen(false)}
          onStartTour={startTour}
        />
      ) : null}

      {touring ? (
        <PinTourOverlay
          stops={tourStops}
          index={tourIndex}
          onNext={tourNext}
          onPrev={tourPrev}
          onClose={endTour}
        />
      ) : null}

      {showRouteSheet && routeResult ? (
        <RouteResultsSheet
          result={routeResult}
          onClose={() => setShowRouteSheet(false)}
          onClear={clearRoute}
          onFocusHazard={(h) => {
            setShowRouteSheet(false);
            setFocus({ lat: h.lat, lng: h.lng, key: h.id });
          }}
        />
      ) : null}
    </div>
  );
}
