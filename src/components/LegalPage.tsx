"use client";

import Link from "next/link";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/components/LanguageProvider";

export function LegalPage() {
  const { t } = useLanguage();
  const s = t.legal.sections;

  const blocks = [
    [s.aboutTitle, s.aboutBody],
    [s.notOfficialTitle, s.notOfficialBody],
    [s.emergencyTitle, s.emergencyBody],
    [s.accuracyTitle, s.accuracyBody],
    [s.privacyTitle, s.privacyBody],
    [s.aiTitle, s.aiBody],
    [s.conductTitle, s.conductBody],
    [s.contactTitle, s.contactBody],
  ] as const;

  return (
    <div className="legal-page">
      <header className="legal-page__top">
        <Link href="/" className="hub-back">
          PinSC
        </Link>
        <LanguageSwitcher />
      </header>
      <article className="legal-page__article">
        <h1>{t.legal.title}</h1>
        <p className="legal-page__updated">{t.legal.updated}</p>
        {blocks.map(([title, body]) => (
          <section key={title} className="legal-page__section">
            <h2>{title}</h2>
            <p>{body}</p>
          </section>
        ))}
        <p className="legal-page__back">
          <Link href="/">{t.common.allServices}</Link>
        </p>
      </article>
    </div>
  );
}
