"use client";

import type { RouteHazard } from "@/lib/route-check";

export type RouteResultView = {
  distanceLabel: string;
  durationLabel: string;
  summary: string;
  blockageCount: number;
  hazards: RouteHazard[];
  attribution: string;
};

type Props = {
  result: RouteResultView;
  onClose: () => void;
  onFocusHazard: (hazard: RouteHazard) => void;
  onClear: () => void;
};

export function RouteResultsSheet({
  result,
  onClose,
  onFocusHazard,
  onClear,
}: Props) {
  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div
        className="route-sheet"
        role="dialog"
        aria-labelledby="route-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="report-sheet__handle" />
        <header className="report-sheet__header">
          <div>
            <p className="report-sheet__eyebrow">Drive check · public OSRM</p>
            <h2 id="route-title">Route & tags</h2>
            <p className="report-sheet__gps">
              {result.distanceLabel} · ~{result.durationLabel}
            </p>
          </div>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Close
          </button>
        </header>

        <p className="route-sheet__summary">{result.summary}</p>

        {result.hazards.length === 0 ? (
          <p className="contact-hint">
            Path looks clear of live PinSC pins within ~100 m.
          </p>
        ) : (
          <ul className="route-hazard-list">
            {result.hazards.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  className={`route-hazard route-hazard--${h.severity}`}
                  onClick={() => onFocusHazard(h)}
                >
                  <strong>
                    {h.severity === "blockage"
                      ? "Blockage"
                      : h.severity === "caution"
                        ? "Caution"
                        : "Tag"}{" "}
                    · {h.brand} · grade {h.grade}
                  </strong>
                  <span>
                    {h.gradeLabel}
                    {h.note ? ` · ${h.note}` : ""}
                  </span>
                  <span>
                    {h.place} · ~{h.distanceFromRouteM} m off path ·{" "}
                    {h.alongRouteM < 1000
                      ? `${h.alongRouteM} m along`
                      : `${(h.alongRouteM / 1000).toFixed(1)} km along`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <p className="hud-attrib route-sheet__attrib">{result.attribution}</p>

        <button type="button" className="ghost-btn" onClick={onClear}>
          Clear route
        </button>
      </div>
    </div>
  );
}
