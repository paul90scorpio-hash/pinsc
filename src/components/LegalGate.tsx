"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";

const STORAGE_KEY = "pinsc-legal-v2";

export function LegalGate() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (pathname === "/present") {
      setOpen(false);
      return;
    }
    try {
      if (window.localStorage.getItem(STORAGE_KEY) !== "1") {
        setOpen(true);
      }
    } catch {
      setOpen(true);
    }
  }, [pathname]);

  function accept() {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* ignore */
    }
    void fetch("/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "legal_accept",
        path: window.location.pathname,
      }),
    }).catch(() => undefined);
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div className="legal-gate" role="dialog" aria-modal="true" aria-labelledby="legal-gate-title">
      <div className="legal-gate__card">
        <p className="legal-gate__eyebrow">PinSC</p>
        <h2 id="legal-gate-title">{t.legal.acceptTitle}</h2>
        <p className="legal-gate__body">{t.legal.acceptBody}</p>
        <ul className="legal-gate__bullets">
          <li>{t.legal.sections.notOfficialTitle}</li>
          <li>{t.legal.sections.emergencyTitle}</li>
          <li>{t.legal.sections.privacyTitle}</li>
        </ul>
        <button type="button" className="primary-btn legal-gate__cta" onClick={accept}>
          {t.legal.acceptCta}
        </button>
        <Link href="/legal" className="legal-gate__link" onClick={accept}>
          {t.legal.readFull}
        </Link>
      </div>
    </div>
  );
}
