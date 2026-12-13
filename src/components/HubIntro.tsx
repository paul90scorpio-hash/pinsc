"use client";

import { useCallback, useEffect, useState } from "react";

const INTRO_MS = 4200;
const STORAGE_KEY = "pinsc-intro-seen";

type Props = {
  onDone: () => void;
};

export function HubIntro({ onDone }: Props) {
  const [leaving, setLeaving] = useState(false);

  const finish = useCallback(() => {
    setLeaving(true);
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* ignore */
    }
    window.setTimeout(onDone, 520);
  }, [onDone]);

  useEffect(() => {
    const timer = window.setTimeout(finish, INTRO_MS);
    return () => window.clearTimeout(timer);
  }, [finish]);

  return (
    <div
      className={`hub-intro${leaving ? " hub-intro--leave" : ""}`}
      role="dialog"
      aria-label="Welcome to PinSC"
      aria-modal="true"
    >
      <div className="hub-intro__atmosphere" aria-hidden>
        <span className="hub-intro__glow hub-intro__glow--a" />
        <span className="hub-intro__glow hub-intro__glow--b" />
        <span className="hub-intro__wave" />
      </div>

      <button type="button" className="hub-intro__stage" onClick={finish}>
        <p className="hub-intro__brand">PinSC</p>
        <h1 className="hub-intro__title">Pin what needs fixing</h1>
        <p className="hub-intro__copy">
          Community maps for water leaks, power cuts, traffic, and road damage
          across Seychelles — free to use, no account needed.
        </p>
        <span className="hub-intro__hint">Tap to continue</span>
        <span className="hub-intro__bar" aria-hidden>
          <span className="hub-intro__bar-fill" />
        </span>
      </button>
    </div>
  );
}

export function shouldShowIntro(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return sessionStorage.getItem(STORAGE_KEY) !== "1";
  } catch {
    return true;
  }
}
