"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Circle,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
  ZoomControl,
} from "react-leaflet";
import L from "leaflet";
import { TileClarity } from "@/components/TileClarity";
import { detectGridOutages } from "@/lib/grid-outages";
import { optimizeTileImage } from "@/lib/image-optimiser";
import type { ServiceConfig } from "@/lib/services";
import type { PublicReport } from "@/lib/types";
import "leaflet/dist/leaflet.css";

const SEYCHELLES_CENTER: [number, number] = [-4.6796, 55.492];
const DEFAULT_ZOOM = 11;
const NATIVE_TILE_ZOOM = 17;

function onImageryTileLoad(event: { tile: HTMLElement }) {
  const tile = event.tile;
  if (!(tile instanceof HTMLImageElement)) return;
  // Prefer the canvas pass once past native zoom; CSS covers the interim.
  const mapRoot = tile.closest(".dilo-map");
  if (mapRoot && !mapRoot.classList.contains("is-overzoom")) return;
  optimizeTileImage(tile);
}

function gradeColor(grade: PublicReport["grade"], accent: string): string {
  const colors: Record<PublicReport["grade"], string> = {
    1: "#9ec5c8",
    2: accent,
    3: accent,
    4: "#c45c26",
    5: "#9b2226",
  };
  return colors[grade];
}

function makeIcon(
  report: PublicReport,
  accent: string,
  highlighted: boolean,
) {
  const color = gradeColor(report.grade, accent);
  const ring = report.type === "street" ? "#0b3d4a" : "#f4e8d0";
  const size = highlighted ? 40 : 28;
  return L.divIcon({
    className: highlighted ? "dilo-marker dilo-marker--tour" : "dilo-marker",
    html: `<span style="--pin:${color};--ring:${ring}"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function MapClickHandler({
  enabled,
  onPick,
}: {
  enabled: boolean;
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      if (!enabled) return;
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function FocusOn({
  focus,
  zoom = 16,
  duration = 0.85,
}: {
  focus: { lat: number; lng: number; key?: string } | null;
  zoom?: number;
  duration?: number;
}) {
  const map = useMap();
  useEffect(() => {
    if (!focus) return;
    map.flyTo([focus.lat, focus.lng], Math.max(zoom, 14), {
      duration,
    });
  }, [focus?.lat, focus?.lng, focus?.key, map, zoom, duration]);
  return null;
}

function FitRoute({
  geometry,
}: {
  geometry: [number, number][] | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (!geometry || geometry.length < 2) return;
    const bounds = L.latLngBounds(geometry.map(([lat, lng]) => [lat, lng]));
    map.fitBounds(bounds.pad(0.18), { animate: true, duration: 0.9 });
  }, [geometry, map]);
  return null;
}

function endpointIcon(kind: "start" | "end") {
  const fill = kind === "start" ? "#1f7a8c" : "#c45c26";
  const label = kind === "start" ? "A" : "B";
  return L.divIcon({
    className: "route-endpoint",
    html: `<span style="--ep:${fill}">${label}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

/** Wait until Leaflet panes exist before adding layers (avoids appendChild crash). */
function MapLayers({ children }: { children: ReactNode }) {
  const map = useMap();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const arm = () => {
      if (cancelled) return;
      // Panes are created after MapContainer mounts; one frame is enough.
      if (map.getPane("tilePane")) {
        map.invalidateSize({ animate: false });
        setReady(true);
        return;
      }
      requestAnimationFrame(arm);
    };
    arm();
    return () => {
      cancelled = true;
      setReady(false);
    };
  }, [map]);

  if (!ready) return null;
  return <>{children}</>;
}

export type RouteOverlay = {
  geometry: [number, number][];
  from: { lat: number; lng: number };
  to: { lat: number; lng: number };
  hazardIds?: string[];
};

type Props = {
  service: ServiceConfig;
  reports: PublicReport[];
  picking: boolean;
  focus?: { lat: number; lng: number; key?: string } | null;
  /** Active Ask PinSC tour pin — pulses and draws focus. */
  highlightId?: string | null;
  route?: RouteOverlay | null;
  onPickLocation: (lat: number, lng: number) => void;
};

function clearLeafletContainer(host: HTMLElement | null) {
  if (!host) return;
  const nodes = host.querySelectorAll(".leaflet-container");
  nodes.forEach((node) => {
    const el = node as HTMLElement & { _leaflet_id?: number };
    delete el._leaflet_id;
  });
}

export function MapView({
  service,
  reports,
  picking,
  focus = null,
  highlightId = null,
  route = null,
  onPickLocation,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [clientReady, setClientReady] = useState(false);
  /** Bumps on each mount / service change so Leaflet never reuses a dead container. */
  const [mapEpoch, setMapEpoch] = useState(0);

  useEffect(() => {
    clearLeafletContainer(hostRef.current);
    setMapEpoch((n) => n + 1);
    setClientReady(true);
    return () => {
      setClientReady(false);
      clearLeafletContainer(hostRef.current);
    };
  }, [service.id]);

  const gridOutages = useMemo(
    () =>
      service.id === "electricity" ? detectGridOutages(reports) : [],
    [service.id, reports],
  );

  const gridLayers = useMemo(
    () =>
      gridOutages.map((grid) => (
        <Circle
          key={grid.id}
          center={[grid.center.lat, grid.center.lng]}
          radius={grid.radiusM}
          pathOptions={{
            color: "#e8c547",
            weight: 3,
            fillColor: "#c9a227",
            fillOpacity: 0.35,
            dashArray: "8 5",
          }}
        >
          <Popup>
            <div className="popup-card popup-card--grid">
              <strong>Grid claimed · likely down</strong>
              <p>
                {grid.count} reports in this area — Couran treats that as a
                feeder / grid outage, not isolated faults.
              </p>
              <p>Highest grade in zone: {grid.maxGrade}</p>
            </div>
          </Popup>
        </Circle>
      )),
    [gridOutages],
  );

  const hazardSet = useMemo(
    () => new Set(route?.hazardIds ?? []),
    [route?.hazardIds],
  );

  const markers = useMemo(
    () =>
      reports.map((report) => (
        <Marker
          key={report.id}
          position={[report.lat, report.lng]}
          zIndexOffset={
            report.id === highlightId || hazardSet.has(report.id) ? 1000 : 0
          }
          icon={makeIcon(
            report,
            service.accent,
            report.id === highlightId || hazardSet.has(report.id),
          )}
        >
          <Popup>
            <div className="popup-card">
              <strong>
                {report.type === "street" ? "Street" : "Residence"} · Grade{" "}
                {report.grade}
              </strong>
              <p>{service.gradeLabels[report.grade]}</p>
              {report.note ? <p>{report.note}</p> : null}
              {report.repostOf ? (
                <p className="popup-private">Reposted — issue still present</p>
              ) : null}
              {report.type === "residence" && report.hasContact ? (
                <p className="popup-private">Contact on file (private)</p>
              ) : null}
              {report.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={report.photoUrl} alt="" />
              ) : null}
              <time dateTime={report.createdAt}>
                {new Date(report.createdAt).toLocaleString()}
              </time>
              {report.hoursRemaining != null ? (
                <p className="popup-private">
                  ~{Math.max(1, Math.ceil(report.hoursRemaining))}h left on map
                  (then decays · repost if still there)
                </p>
              ) : null}
            </div>
          </Popup>
        </Marker>
      )),
    [reports, service, highlightId, hazardSet],
  );

  useEffect(() => {
    document.body.classList.toggle("picking", picking);
    return () => document.body.classList.remove("picking");
  }, [picking]);

  if (!clientReady) {
    return (
      <div ref={hostRef} className="map-host">
        <div className="map-loading">Loading map…</div>
      </div>
    );
  }

  return (
    <div ref={hostRef} className="map-host">
    <MapContainer
      key={`${service.id}-${mapEpoch}`}
      center={SEYCHELLES_CENTER}
      zoom={DEFAULT_ZOOM}
      className="dilo-map"
      zoomControl={false}
      minZoom={9}
      maxZoom={19}
    >
      <MapLayers>
        {/* Esri often has no fresh tiles past ~17 for Seychelles — upscale + clarity pass. */}
        <TileLayer
          className="clarity-imagery"
          attribution='Tiles &copy; <a href="https://www.esri.com/">Esri</a>'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          maxZoom={19}
          maxNativeZoom={NATIVE_TILE_ZOOM}
          detectRetina={false}
          crossOrigin="anonymous"
          eventHandlers={{ tileload: onImageryTileLoad }}
        />
        <TileLayer
          attribution=""
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
          maxZoom={19}
          maxNativeZoom={NATIVE_TILE_ZOOM}
          detectRetina={false}
          opacity={0.9}
        />
        <TileClarity />
        <ZoomControl position="topright" />
        <FocusOn
          focus={focus}
          zoom={highlightId ? 17 : 16}
          duration={highlightId ? 1.15 : 0.85}
        />
        <FitRoute geometry={route?.geometry ?? null} />
        <MapClickHandler enabled={picking} onPick={onPickLocation} />
        {route ? (
          <>
            <Polyline
              positions={route.geometry}
              pathOptions={{
                color: "#f4e8d0",
                weight: 6,
                opacity: 0.95,
              }}
            />
            <Polyline
              positions={route.geometry}
              pathOptions={{
                color: "#c45c26",
                weight: 3,
                opacity: 0.9,
              }}
            />
            <Marker
              position={[route.from.lat, route.from.lng]}
              icon={endpointIcon("start")}
              zIndexOffset={1200}
            />
            <Marker
              position={[route.to.lat, route.to.lng]}
              icon={endpointIcon("end")}
              zIndexOffset={1200}
            />
          </>
        ) : null}
        {gridLayers}
        {markers}
      </MapLayers>
    </MapContainer>
    </div>
  );
}
