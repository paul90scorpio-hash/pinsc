"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { FloatTab3D } from "@/components/FloatTab3D";
import { HelpSheet } from "@/components/HelpSheet";
import { HubIntro, shouldShowIntro } from "@/components/HubIntro";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/components/LanguageProvider";
import { SeychellesMapDisc } from "@/components/SeychellesMapDisc";
import { SERVICE_ORDER, SERVICES, type ServiceId } from "@/lib/services";

const ORBIT_SLOTS = [
  { id: "water" as const, slot: 0 },
  { id: "electricity" as const, slot: 1 },
  { id: "traffic" as const, slot: 2 },
  { id: "potholes" as const, slot: 3 },
];

export function HubHome() {
  const { t, format } = useLanguage();
  const [counts, setCounts] = useState<Record<ServiceId, number> | null>(null);
  const [paused, setPaused] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [introReady, setIntroReady] = useState(false);
  const [askOpen, setAskOpen] = useState(false);

  useEffect(() => {
    setShowIntro(shouldShowIntro());
    setIntroReady(true);
  }, []);

  useEffect(() => {
    void fetch("/api/reports?summary=1")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setCounts(data as Record<ServiceId, number>);
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className={`hub ${paused ? "hub--paused" : ""}`}>
      {introReady && showIntro ? (
        <HubIntro onDone={() => setShowIntro(false)} />
      ) : null}
      <div className="hub-atmosphere" aria-hidden>
        <span className="hub-blob hub-blob--a" />
        <span className="hub-blob hub-blob--b" />
        <span className="hub-blob hub-blob--c" />
      </div>

      <header className="hub-top">
        <p className="hub-top__brand">PinSC</p>
        <LanguageSwitcher />
      </header>

      <div className="hub-stage">
        <div
          className="hub-orbit-box"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setPaused(false);
            }
          }}
        >
          <div className="hub-core">
            <span className="hub-ring hub-ring--1" aria-hidden />
            <span className="hub-ring hub-ring--2" aria-hidden />
            <span className="hub-ring hub-ring--3" aria-hidden />
            <SeychellesMapDisc />
            <div className="hub-core__face">
              <p className="hub-brand">PinSC</p>
              <p className="hub-lead">{t.hub.lead}</p>
            </div>
          </div>

          <div
            className="hub-orbit"
            aria-hidden
            style={{ animationPlayState: paused ? "paused" : "running" }}
          />

          <nav className="hub-floats" aria-label="Services">
            {ORBIT_SLOTS.map(({ id, slot }) => {
              const service = SERVICES[id];
              const count = counts?.[id];
              return (
                <FloatTab3D
                  key={id}
                  service={id}
                  href={`/s/${id}`}
                  className={`hub-float hub-float--${slot}`}
                  style={
                    {
                      "--card-accent": service.accent,
                      "--card-soft": service.accentSoft,
                      "--float-delay": `${slot * 0.35}s`,
                    } as CSSProperties
                  }
                >
                  <span className="hub-float__pulse" aria-hidden />
                  <span className="hub-float__label">
                    {t.services[id].label}
                  </span>
                  <span className="hub-float__brand">{service.brand}</span>
                  <span className="hub-float__tag">
                    {t.services[id].tagline}
                  </span>
                  <span className="hub-float__meta">
                    {count === undefined
                      ? t.common.open
                      : format(t.common.openCount, { count })}
                  </span>
                </FloatTab3D>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="hub-bottom">
        <p className="hub-hint">{t.hub.hint}</p>
        <footer className="hub-footer">
          <p>{t.hub.footer}</p>
          <p className="hub-footer__links">
            <Link href="/legal">{t.legal.navLabel}</Link>
            <span aria-hidden>·</span>
            <span>{t.legal.sections.notOfficialTitle}</span>
          </p>
        </footer>
      </div>

      <nav className="hub-list" aria-label={t.hub.servicesAria}>
        {SERVICE_ORDER.map((id) => {
          const service = SERVICES[id];
          return (
            <Link
              key={id}
              href={`/s/${id}`}
              className="hub-list__item"
              style={{ "--card-accent": service.accent } as CSSProperties}
            >
              <span className="hub-list__swatch" aria-hidden />
              <span className="hub-list__text">
                <span>{service.brand}</span>
                <span>{t.services[id].label}</span>
              </span>
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        className="hub-ask-fab"
        onClick={() => setAskOpen(true)}
      >
        {t.hub.askPin}
      </button>

      {askOpen ? <HelpSheet onClose={() => setAskOpen(false)} /> : null}
    </div>
  );
}
