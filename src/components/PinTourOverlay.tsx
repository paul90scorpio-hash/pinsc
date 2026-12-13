"use client";

import type { CSSProperties } from "react";
import { characterFor } from "@/lib/help-characters";
import type { MapTourStop } from "@/lib/map-tour";
import { SERVICES } from "@/lib/services";

type Props = {
  stops: MapTourStop[];
  index: number;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
};

export function PinTourOverlay({
  stops,
  index,
  onNext,
  onPrev,
  onClose,
}: Props) {
  const stop = stops[index];
  if (!stop) return null;

  const character = characterFor(stop.service);
  const accent = SERVICES[stop.service].accent;

  return (
    <div
      className="pin-tour"
      role="dialog"
      aria-label={`Map tour stop ${index + 1} of ${stops.length}`}
      style={
        {
          "--tour-accent": accent,
          "--tour-accent-soft": character.accentSoft,
        } as CSSProperties
      }
    >
      <div className="pin-tour__float" key={stop.id}>
        <header className="pin-tour__head">
          <span
            className="help-avatar help-avatar--sm"
            style={{
              background: `linear-gradient(145deg, ${character.accentSoft}, ${character.accent})`,
            }}
            aria-hidden
          >
            {character.mark}
          </span>
          <div>
            <p className="pin-tour__eyebrow">
              {character.name} · stop {index + 1} of {stops.length}
            </p>
            <h3>{stop.title}</h3>
          </div>
          <button type="button" className="ghost-btn" onClick={onClose}>
            End
          </button>
        </header>

        <p className="pin-tour__narrator">{stop.narrator}</p>

        <dl className="pin-tour__facts">
          <div>
            <dt>Where</dt>
            <dd>{stop.place}</dd>
          </div>
          <div>
            <dt>What</dt>
            <dd>{stop.subtitle}</dd>
          </div>
          <div>
            <dt>Pinned</dt>
            <dd>
              {stop.pinnedAt} · open {stop.openFor}
              {stop.hoursLeft ? ` · ${stop.hoursLeft}` : ""}
            </dd>
          </div>
          {stop.note ? (
            <div>
              <dt>Note</dt>
              <dd>{stop.note}</dd>
            </div>
          ) : null}
        </dl>

        <div className="pin-tour__dots" aria-hidden>
          {stops.map((s, i) => (
            <span
              key={s.id}
              className={
                i === index
                  ? "pin-tour__dot is-active"
                  : i < index
                    ? "pin-tour__dot is-done"
                    : "pin-tour__dot"
              }
            />
          ))}
        </div>

        <div className="pin-tour__actions">
          <button
            type="button"
            className="ghost-btn"
            onClick={onPrev}
            disabled={index === 0}
          >
            Back
          </button>
          <button
            type="button"
            className="primary-btn pin-tour__next"
            onClick={onNext}
            style={{
              background: `linear-gradient(135deg, ${accent}, #12262c)`,
            }}
          >
            {index >= stops.length - 1 ? "Done" : "Next pin"}
          </button>
        </div>
      </div>
    </div>
  );
}
