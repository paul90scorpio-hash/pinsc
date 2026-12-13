"use client";

import { useEffect, useState, useTransition } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { compressImage } from "@/lib/compress-image";
import type { RepostOption } from "@/lib/pin-lifetime";
import { serviceHasPinDecay } from "@/lib/pin-lifetime";
import type { ServiceConfig } from "@/lib/services";
import type { IssueType, PublicReport } from "@/lib/types";

type Props = {
  service: ServiceConfig;
  lat: number;
  lng: number;
  locationSource?: "gps" | "map";
  accuracyM?: number | null;
  onClose: () => void;
  onCreated: (report: PublicReport) => void;
};

export function ReportSheet({
  service,
  lat,
  lng,
  locationSource = "map",
  accuracyM = null,
  onClose,
  onCreated,
}: Props) {
  const { locale, t } = useLanguage();
  const [type, setType] = useState<IssueType>("street");
  const [grade, setGrade] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>();
  const [assistTip, setAssistTip] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [assisting, startAssist] = useTransition();
  const [repostOptions, setRepostOptions] = useState<RepostOption[]>([]);
  const [repostOf, setRepostOf] = useState<string | null>(null);
  const [loadingReposts, setLoadingReposts] = useState(false);

  const needsContact =
    type === "residence" && service.requireContactForResidence;
  const canRepost = serviceHasPinDecay(service.id);

  useEffect(() => {
    if (!canRepost) return;
    let cancelled = false;
    setLoadingReposts(true);
    void fetch(
      `/api/reports?nearby=1&service=${service.id}&lat=${lat}&lng=${lng}`,
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { options?: RepostOption[] } | null) => {
        if (cancelled) return;
        setRepostOptions(Array.isArray(data?.options) ? data.options : []);
      })
      .catch(() => {
        if (!cancelled) setRepostOptions([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingReposts(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canRepost, service.id, lat, lng]);

  function applyRepost(option: RepostOption | null) {
    if (!option) {
      setRepostOf(null);
      return;
    }
    setRepostOf(option.id);
    setType(option.type);
    setGrade(option.grade);
    if (option.note) setNote(option.note);
  }

  async function onPhotoChange(file: File | null) {
    if (!file) {
      setPhotoDataUrl(undefined);
      return;
    }
    try {
      const dataUrl = await compressImage(file);
      setPhotoDataUrl(dataUrl);
      setError(null);
    } catch {
      setError(t.report.photoError);
    }
  }

  function suggestAssist() {
    setError(null);
    startAssist(async () => {
      try {
        const res = await fetch("/api/help", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "assist",
            service: service.id,
            note: note.trim() || undefined,
            photoDataUrl,
            locale,
          }),
        });
        const data = (await res.json().catch(() => null)) as {
          grade?: 1 | 2 | 3 | 4 | 5;
          note?: string;
          tip?: string;
          error?: string;
        } | null;
        if (!res.ok) {
          throw new Error(data?.error || t.report.suggestError);
        }
        if (data?.grade) setGrade(data.grade);
        if (typeof data?.note === "string" && data.note.trim()) {
          setNote(data.note.trim().slice(0, 280));
        }
        setAssistTip(data?.tip?.trim() || null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not suggest");
      }
    });
  }

  function submit() {
    setError(null);

    if (needsContact) {
      if (name.trim().length < 2) {
        setError(t.report.nameRequired);
        return;
      }
      if (phone.replace(/[\s()-]/g, "").length < 6) {
        setError(t.report.phoneRequired);
        return;
      }
    }

    startTransition(async () => {
      try {
        const res = await fetch("/api/reports", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            service: service.id,
            lat,
            lng,
            type,
            grade,
            note: note.trim() || undefined,
            photoDataUrl,
            repostOf: repostOf || undefined,
            contact: needsContact
              ? {
                  name: name.trim(),
                  phone: phone.trim(),
                  accountNumber: accountNumber.trim() || undefined,
                }
              : undefined,
          }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as {
            error?: string;
          } | null;
          if (res.status === 429) {
            throw new Error(
              data?.error || "Too many reports — wait a minute and try again",
            );
          }
          if (res.status === 413) {
            throw new Error("Photo is too large — try a smaller one");
          }
          throw new Error(data?.error || "Submit failed");
        }
        const report = (await res.json()) as PublicReport;
        onCreated(report);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Submit failed");
      }
    });
  }

  return (
    <div className="report-sheet" role="dialog" aria-labelledby="report-title">
      <div className="report-sheet__handle" />
      <header className="report-sheet__header">
        <div>
          <p className="report-sheet__eyebrow">
            {repostOf
              ? t.common.repostEyebrow
              : needsContact
                ? t.common.residenceRequired
                : type === "street"
                  ? t.common.anonymousStreet
                  : t.common.quickReport}
          </p>
          <h2 id="report-title">
            {t.common.report} · {t.services[service.id].label}
          </h2>
          {locationSource === "gps" ? (
            <p className="report-sheet__gps">
              {t.common.fromGps}
              {accuracyM != null && accuracyM > 0
                ? ` · ±${Math.round(accuracyM)} m`
                : ""}
            </p>
          ) : null}
          {canRepost ? (
            <p className="report-sheet__gps">{t.map.decayHint}</p>
          ) : null}
        </div>
        <button type="button" className="ghost-btn" onClick={onClose}>
          {t.common.close}
        </button>
      </header>

      {canRepost ? (
        <div className="repost-block">
          <p className="field-label">Same issue still there?</p>
          {loadingReposts ? (
            <p className="contact-hint">Checking nearby pins…</p>
          ) : repostOptions.length === 0 ? (
            <p className="contact-hint">
              No nearby {service.brand} pin to renew — this will be a new
              report.
            </p>
          ) : (
            <div className="repost-list" role="list">
              <button
                type="button"
                className={
                  repostOf == null ? "repost-option active" : "repost-option"
                }
                onClick={() => applyRepost(null)}
              >
                <strong>New report</strong>
                <span>Fresh pin at this spot</span>
              </button>
              {repostOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={
                    repostOf === option.id
                      ? "repost-option active"
                      : "repost-option"
                  }
                  onClick={() => applyRepost(option)}
                >
                  <strong>
                    Repost · {option.type} · grade {option.grade}
                    {option.status === "expired" ? " · decayed" : ""}
                  </strong>
                  <span>
                    {option.placeHint} · {option.openForOrExpired}
                    {option.note ? ` · “${option.note.slice(0, 60)}”` : ""}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {service.allowResidence ? (
        <div className="choice-row" role="group" aria-label="Issue type">
          <button
            type="button"
            className={type === "street" ? "choice active" : "choice"}
            onClick={() => setType("street")}
          >
            {t.common.street}
          </button>
          <button
            type="button"
            className={type === "residence" ? "choice active" : "choice"}
            onClick={() => setType("residence")}
          >
            {t.common.residence}
          </button>
        </div>
      ) : null}

      {needsContact ? (
        <div className="contact-block">
          <p className="contact-hint">{t.common.contactHint}</p>
          <label className="field-label" htmlFor="contact-name">
            {t.common.fullName}
          </label>
          <input
            id="contact-name"
            className="text-input"
            autoComplete="name"
            maxLength={80}
            placeholder={t.common.yourName}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <label className="field-label" htmlFor="contact-phone">
            {t.common.phone}
          </label>
          <input
            id="contact-phone"
            className="text-input"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            maxLength={20}
            placeholder="e.g. 2712345"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <label className="field-label" htmlFor="contact-account">
            {t.common.accountOptional}{" "}
            <span>{t.common.optional}</span>
          </label>
          <input
            id="contact-account"
            className="text-input"
            maxLength={40}
            placeholder={t.common.accountPlaceholder}
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
          />
        </div>
      ) : null}

      <label className="field-label" htmlFor="grade">
        {t.common.grade}
      </label>
      <div className="grade-row" id="grade">
        {([1, 2, 3, 4, 5] as const).map((value) => (
          <button
            key={value}
            type="button"
            className={grade === value ? "grade active" : "grade"}
            onClick={() => setGrade(value)}
            title={service.gradeLabels[value]}
          >
            {value}
          </button>
        ))}
      </div>
      <p className="grade-hint">{service.gradeLabels[grade]}</p>

      <label className="field-label" htmlFor="photo">
        {t.common.photo} <span>{t.common.optional}</span>
      </label>
      <input
        id="photo"
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => onPhotoChange(e.target.files?.[0] ?? null)}
      />
      {photoDataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoDataUrl} alt="Report preview" className="photo-preview" />
      ) : null}

      <label className="field-label" htmlFor="note">
        {t.common.note} <span>{t.common.optional}</span>
      </label>
      <input
        id="note"
        className="text-input"
        maxLength={280}
        placeholder={service.notePlaceholder}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />

      <button
        type="button"
        className="assist-btn"
        disabled={pending || assisting}
        onClick={suggestAssist}
      >
        {assisting
          ? t.common.suggesting
          : photoDataUrl
            ? t.common.suggestPhoto
            : t.common.suggest}
      </button>
      {assistTip ? <p className="assist-tip">{assistTip}</p> : null}

      {error ? <p className="form-error">{error}</p> : null}

      <p className="report-legal">
        {t.report.legalLine}{" "}
        <a href="/legal">{t.legal.navLabel}</a>
      </p>

      <button
        type="button"
        className="primary-btn"
        disabled={pending || assisting}
        onClick={submit}
        style={{ background: `linear-gradient(135deg, ${service.accent}, #12262c)` }}
      >
        {pending
          ? t.common.submitting
          : repostOf
            ? t.common.repostKeep
            : t.common.submit}
      </button>

      {service.hotline ? (
        <p className="puc-nudge">
          {t.common.officialLine}{" "}
          <a href={`tel:${service.hotline.tel}`}>
            {service.hotline.label.replace(/^Call\s+/i, "")}
          </a>
        </p>
      ) : null}
    </div>
  );
}
