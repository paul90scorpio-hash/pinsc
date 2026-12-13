"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
} from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { characterFor } from "@/lib/help-characters";
import type { MapTourStop } from "@/lib/map-tour";
import type { ServiceId } from "@/lib/services";

type ChatTurn = {
  role: "user" | "assistant";
  text: string;
};

type Props = {
  service?: ServiceId;
  onClose: () => void;
  /** When set (on a live map), pin answers start a fly-to tour. */
  onStartTour?: (stops: MapTourStop[]) => void;
};

export function HelpSheet({ service, onClose, onStartTour }: Props) {
  const { locale, t, format } = useLanguage();
  const character = characterFor(service, locale);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [aiMode, setAiMode] = useState<"ai" | "tips" | "loading">("loading");
  const [pending, startTransition] = useTransition();
  const [turns, setTurns] = useState<ChatTurn[]>(() => [
    { role: "assistant", text: character.greeting },
  ]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const greetingLocale = useRef(locale);

  useEffect(() => {
    if (greetingLocale.current === locale) return;
    greetingLocale.current = locale;
    const next = characterFor(service, locale);
    setTurns([{ role: "assistant", text: next.greeting }]);
  }, [locale, service]);

  useEffect(() => {
    void fetch("/api/help")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { mode?: string } | null) => {
        setAiMode(data?.mode === "ai" ? "ai" : "tips");
      })
      .catch(() => setAiMode("tips"));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, pending]);

  function send(rawMessage?: string, opts?: { forceTour?: boolean }) {
    const message = (rawMessage ?? input).trim();
    if (!message || pending) return;
    if (!rawMessage) setInput("");
    setError(null);
    setTurns((prev) => [...prev, { role: "user", text: message }]);

    startTransition(async () => {
      try {
        const res = await fetch("/api/help", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "chat",
            service,
            message,
            locale,
            forceTour: opts?.forceTour === true,
          }),
        });
        const data = (await res.json().catch(() => null)) as {
          reply?: string;
          error?: string;
          tour?: MapTourStop[];
        } | null;
        if (!res.ok) {
          throw new Error(data?.error || "Help request failed");
        }
        const reply = data?.reply || t.help.retry;
        setTurns((prev) => [
          ...prev,
          {
            role: "assistant",
            text: reply,
          },
        ]);
        const tour = Array.isArray(data?.tour) ? data.tour : [];
        if (tour.length > 0 && onStartTour) {
          window.setTimeout(() => onStartTour(tour), 700);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Help request failed");
        setTurns((prev) => [
          ...prev,
          {
            role: "assistant",
            text: t.help.reachFail,
          },
        ]);
      }
    });
  }

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div
        className="help-sheet"
        role="dialog"
        aria-labelledby="help-title"
        onClick={(e) => e.stopPropagation()}
        style={
          {
            "--help-accent": character.accent,
            "--help-accent-soft": character.accentSoft,
          } as CSSProperties
        }
      >
        <div className="report-sheet__handle" />
        <header className="help-sheet__hero">
          <div
            className="help-avatar"
            aria-hidden
            style={{
              background: `linear-gradient(145deg, ${character.accentSoft}, ${character.accent})`,
            }}
          >
            {character.mark}
          </div>
          <div className="help-sheet__hero-text">
            <p className="report-sheet__eyebrow">
              {character.role}
              {aiMode === "ai"
                ? ` · ${t.help.liveAi}`
                : aiMode === "tips"
                  ? ` · ${t.help.tipsMode}`
                  : ""}
            </p>
            <h2 id="help-title">{character.name}</h2>
            <p className="help-sheet__kin">{character.kin}</p>
          </div>
          <button type="button" className="ghost-btn" onClick={onClose}>
            {t.common.close}
          </button>
        </header>

        <div className="help-sheet__thread" aria-live="polite">
          {turns.map((turn, i) => (
            <div
              key={`${turn.role}-${i}`}
              className={
                turn.role === "user"
                  ? "help-turn help-turn--user"
                  : "help-turn help-turn--assistant"
              }
            >
              {turn.role === "assistant" ? (
                <span
                  className="help-avatar help-avatar--sm"
                  aria-hidden
                  style={{
                    background: `linear-gradient(145deg, ${character.accentSoft}, ${character.accent})`,
                  }}
                >
                  {character.mark}
                </span>
              ) : null}
              <p
                className={
                  turn.role === "user"
                    ? "help-bubble help-bubble--user"
                    : "help-bubble help-bubble--assistant"
                }
              >
                {turn.text}
              </p>
            </div>
          ))}
          {pending ? (
            <div className="help-turn help-turn--assistant">
              <span
                className="help-avatar help-avatar--sm"
                aria-hidden
                style={{
                  background: `linear-gradient(145deg, ${character.accentSoft}, ${character.accent})`,
                }}
              >
                {character.mark}
              </span>
              <p className="help-bubble help-bubble--assistant help-bubble--pending">
                {t.common.thinking}
              </p>
            </div>
          ) : null}
          <div ref={bottomRef} />
        </div>

        {error ? <p className="form-error">{error}</p> : null}

        {onStartTour ? (
          <div className="help-sheet__actions">
            <button
              type="button"
              className="help-tour-cta"
              disabled={pending}
              onClick={() => send(t.help.tourPrompt, { forceTour: true })}
            >
              {t.help.tourCta}
            </button>
          </div>
        ) : null}

        <form
          className="help-sheet__form"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            className="text-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={500}
            placeholder={format(t.help.askPlaceholder, {
              name: character.name,
            })}
            aria-label={format(t.common.askNamed, { name: character.name })}
            disabled={pending}
          />
          <button
            type="submit"
            className="primary-btn help-sheet__send"
            disabled={pending || !input.trim()}
            style={{
              background: `linear-gradient(135deg, ${character.accent}, #12262c)`,
            }}
          >
            {t.common.ask}
          </button>
        </form>
      </div>
    </div>
  );
}
