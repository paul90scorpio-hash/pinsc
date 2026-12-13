"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";

type Slide = {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  points?: string[];
  accent: string;
  accentSoft: string;
  visual: "hub" | "problem" | "vision" | "portals" | "benefits" | "safety" | "close";
  speak: string;
};

const SLIDES: Slide[] = [
  {
    id: "open",
    eyebrow: "PinSC · Seychelles",
    title: "Live civic pins,\nshared in real time",
    body: "A professional overview of the product brief, vision, and community benefits.",
    accent: "#1f7a8c",
    accentSoft: "#7eb8c9",
    visual: "hub",
    speak:
      "Welcome. This is PinSC — live civic pins for Seychelles. In the next few minutes, we will cover the brief, the vision, and the benefits for communities across the islands.",
  },
  {
    id: "problem",
    eyebrow: "The brief · Problem",
    title: "Issues are felt locally\nbefore they are filed",
    body: "Water leaks, blackouts, jammed roads, and potholes show up in neighbourhoods long before a formal ticket.",
    points: [
      "Neighbours often don’t know if the same fault was already reported",
      "There is no shared live picture of what is open right now",
      "People still need clear safety guidance — and real hotlines",
    ],
    accent: "#c45c26",
    accentSoft: "#e8a078",
    visual: "problem",
    speak:
      "The brief starts with a local problem. On Mahé and the other islands, leaks, blackouts, traffic, and road damage are felt in the neighbourhood first. People often cannot see whether an issue was already reported, and they need safety guidance without replacing police or P U C.",
  },
  {
    id: "vision",
    eyebrow: "Vision",
    title: "One hub. Four live maps.\nHonest, civic, Seychelles-first.",
    body: "PinSC is an independent community tool — not PUC, not SLTA, not government — that makes open issues visible on a map.",
    points: [
      "Civic, not official — clear legal posture",
      "Safety first — emergencies still call police or PUC 4678910",
      "Public map, private contacts — street pins stay anonymous",
      "English and Kreol Seselwa, open map data",
    ],
    accent: "#0b3d4a",
    accentSoft: "#7eb8c9",
    visual: "vision",
    speak:
      "The vision is simple. One hub, four live maps, built for Seychelles. PinSC is civic, not official. Safety comes first. Street pins stay anonymous on the public map. And the product speaks English and Kreol, using open map data.",
  },
  {
    id: "portals",
    eyebrow: "Product · Four portals",
    title: "Dilo · Kouran · Lari · Trou",
    body: "Each portal has its own character, severity grades, and map behaviour.",
    points: [
      "Dilo — water leaks and outages",
      "Kouran — power disruptions and grid-down claims",
      "Lari — traffic, blockages, route awareness",
      "Trou — road surface damage",
    ],
    accent: "#c9a227",
    accentSoft: "#e8d48b",
    visual: "portals",
    speak:
      "The product is four portals under PinSC. Dilo for water. Kouran for power. Lari for traffic. And Trou for road surface damage. Ask PinSC can guide residents and take them to open issues on the map, one pin at a time.",
  },
  {
    id: "benefits",
    eyebrow: "Benefits",
    title: "What communities gain",
    body: "A shared live layer that helps people act sooner — and smarter.",
    points: [
      "See open issues near you before you add a duplicate pin",
      "Pin severity with clear grades neighbours understand",
      "Ask PinSC for practical next steps in EN or Kreol",
      "Drivers can check routes against live community tags",
      "Residence contacts stay off the public map",
    ],
    accent: "#1f7a8c",
    accentSoft: "#a8d4df",
    visual: "benefits",
    speak:
      "The benefits are practical. Residents can see what is already open, avoid duplicate noise, and pin with clear severity. Ask PinSC gives short next steps in English or Kreol. Drivers can check a route against community tags. And private residence contacts never appear on the public map.",
  },
  {
    id: "safety",
    eyebrow: "Trust · Boundaries",
    title: "Designed to stay honest",
    body: "PinSC complements official channels. It does not replace them.",
    points: [
      "Not an official ticket system",
      "Not a substitute for emergency services",
      "Community reports can be wrong or outdated — treated as neighbour tips",
      "Evaluation demo today; durable public ops with clear ownership",
    ],
    accent: "#5c4d3c",
    accentSoft: "#b5a48c",
    visual: "safety",
    speak:
      "Trust depends on clear boundaries. PinSC is not an official ticket system, and it is not a substitute for emergency services. Pins are neighbour tips, not verified sensors. The near-term posture is a clear evaluation build, then harden for lasting public use.",
  },
  {
    id: "close",
    eyebrow: "PinSC",
    title: "See it. Pin it.\nHelp the next neighbour.",
    body: "Ready for a live walkthrough of the hub and any portal map.",
    points: [
      "Live demo: pinsc.vercel.app",
      "Portals: Dilo, Kouran, Lari, Trou",
      "Owned locally · Seychelles-first",
    ],
    accent: "#1f7a8c",
    accentSoft: "#7eb8c9",
    visual: "close",
    speak:
      "Thank you. PinSC — see it, pin it, help the next neighbour. We are ready for a live walkthrough of the hub and any portal map.",
  },
];

function pickFemaleVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const prefer = [
    /samantha/i,
    /zira/i,
    /susan/i,
    /hazel/i,
    /karen/i,
    /moira/i,
    /google uk english female/i,
    /google us english female/i,
    /microsoft.*(aria|jenny|sara|sonia)/i,
    /female/i,
    /\ben-gb\b.*female/i,
    /\ben-us\b.*female/i,
  ];

  for (const re of prefer) {
    const hit = voices.find((v) => re.test(`${v.name} ${v.lang}`));
    if (hit) return hit;
  }

  const en = voices.filter((v) => /^en/i.test(v.lang));
  return en[0] ?? voices[0] ?? null;
}

export function PitchPresentation() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [voicesReady, setVoicesReady] = useState(false);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const autoRef = useRef(false);

  const slide = SLIDES[index];
  const atEnd = index >= SLIDES.length - 1;

  useEffect(() => {
    if (!window.speechSynthesis) return;
    const bump = () => setVoicesReady(true);
    bump();
    window.speechSynthesis.addEventListener("voiceschanged", bump);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", bump);
      window.speechSynthesis.cancel();
    };
  }, []);

  const stopSpeech = useCallback(() => {
    if (typeof window === "undefined") return;
    window.speechSynthesis?.cancel();
    utterRef.current = null;
  }, []);

  const speakSlide = useCallback(
    (i: number, onDone?: () => void) => {
      stopSpeech();
      if (muted || !window.speechSynthesis) {
        onDone?.();
        return;
      }
      const text = SLIDES[i]?.speak;
      if (!text) {
        onDone?.();
        return;
      }
      const u = new SpeechSynthesisUtterance(text);
      const voice = pickFemaleVoice();
      if (voice) u.voice = voice;
      u.rate = 0.94;
      u.pitch = 1.02;
      u.volume = 1;
      u.onend = () => {
        utterRef.current = null;
        onDone?.();
      };
      u.onerror = () => {
        utterRef.current = null;
        onDone?.();
      };
      utterRef.current = u;
      window.speechSynthesis.speak(u);
    },
    [muted, stopSpeech],
  );

  const goTo = useCallback(
    (next: number, withVoice = true) => {
      const clamped = Math.max(0, Math.min(SLIDES.length - 1, next));
      setIndex(clamped);
      setProgress((clamped / (SLIDES.length - 1)) * 100);
      if (withVoice && (playing || autoRef.current)) {
        speakSlide(clamped, () => {
          if (!autoRef.current) return;
          if (clamped < SLIDES.length - 1) {
            window.setTimeout(() => goTo(clamped + 1, true), 550);
          } else {
            setPlaying(false);
            autoRef.current = false;
          }
        });
      }
    },
    [playing, speakSlide],
  );

  function startPresentation(fromStart = false) {
    const start = fromStart ? 0 : index;
    if (fromStart) {
      setIndex(0);
      setProgress(0);
    }
    autoRef.current = true;
    setPlaying(true);
    speakSlide(start, () => {
      if (!autoRef.current) return;
      if (start < SLIDES.length - 1) {
        window.setTimeout(() => goTo(start + 1, true), 550);
      } else {
        setPlaying(false);
        autoRef.current = false;
      }
    });
  }

  function pausePresentation() {
    autoRef.current = false;
    setPlaying(false);
    stopSpeech();
  }

  function toggleMute() {
    setMuted((m) => {
      const next = !m;
      if (next) stopSpeech();
      return next;
    });
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        autoRef.current = false;
        setPlaying(false);
        stopSpeech();
        goTo(Math.min(index + 1, SLIDES.length - 1), false);
        if (!muted) speakSlide(Math.min(index + 1, SLIDES.length - 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        autoRef.current = false;
        setPlaying(false);
        stopSpeech();
        goTo(Math.max(index - 1, 0), false);
        if (!muted) speakSlide(Math.max(index - 1, 0));
      } else if (e.key === "Escape") {
        pausePresentation();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, muted, goTo, speakSlide, stopSpeech]);

  useEffect(() => {
    setProgress((index / (SLIDES.length - 1)) * 100);
  }, [index]);

  // Warm voices on first interaction hint
  useEffect(() => {
    if (voicesReady) return;
    window.speechSynthesis?.getVoices();
  }, [voicesReady]);

  return (
    <div
      className="pitch"
      style={
        {
          "--pitch-accent": slide.accent,
          "--pitch-accent-soft": slide.accentSoft,
        } as CSSProperties
      }
    >
      <div className="pitch__bg" aria-hidden data-visual={slide.visual} />
      <div className="pitch__wash" aria-hidden />

      <header className="pitch__top">
        <Link href="/" className="pitch__brand">
          PinSC
        </Link>
        <p className="pitch__meta">Professional presentation · interactive</p>
        <div className="pitch__top-actions">
          <button type="button" className="pitch__ghost" onClick={toggleMute}>
            {muted ? "Unmute" : "Mute"}
          </button>
          {playing ? (
            <button type="button" className="pitch__ghost" onClick={pausePresentation}>
              Pause
            </button>
          ) : (
            <button
              type="button"
              className="pitch__cta"
              onClick={() => startPresentation(index === 0)}
            >
              {index === 0 ? "Play with voice" : "Resume autoplay"}
            </button>
          )}
        </div>
      </header>

      <div className="pitch__progress" aria-hidden>
        <span style={{ width: `${progress}%` }} />
      </div>

      <main className="pitch__stage" key={slide.id}>
        <div className="pitch__copy">
          <p className="pitch__eyebrow">{slide.eyebrow}</p>
          <h1>
            {slide.title.split("\n").map((line) => (
              <span key={line}>
                {line}
                <br />
              </span>
            ))}
          </h1>
          <p className="pitch__body">{slide.body}</p>
          {slide.points ? (
            <ul className="pitch__points">
              {slide.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          ) : null}
        </div>

        <aside className="pitch__visual" aria-hidden>
          <PitchVisual kind={slide.visual} />
        </aside>
      </main>

      <nav className="pitch__nav" aria-label="Presentation controls">
        <button
          type="button"
          className="pitch__ghost"
          disabled={index === 0}
          onClick={() => {
            autoRef.current = false;
            setPlaying(false);
            stopSpeech();
            goTo(index - 1, false);
            if (!muted) speakSlide(index - 1);
          }}
        >
          Back
        </button>

        <div className="pitch__dots">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={
                i === index
                  ? "pitch__dot is-active"
                  : i < index
                    ? "pitch__dot is-done"
                    : "pitch__dot"
              }
              aria-label={`Slide ${i + 1}: ${s.eyebrow}`}
              onClick={() => {
                autoRef.current = false;
                setPlaying(false);
                stopSpeech();
                goTo(i, false);
                if (!muted) speakSlide(i);
              }}
            />
          ))}
        </div>

        {atEnd ? (
          <Link href="/" className="pitch__cta">
            Open live app
          </Link>
        ) : (
          <button
            type="button"
            className="pitch__cta"
            onClick={() => {
              autoRef.current = false;
              setPlaying(false);
              stopSpeech();
              goTo(index + 1, false);
              if (!muted) speakSlide(index + 1);
            }}
          >
            Next
          </button>
        )}
      </nav>

      <p className="pitch__hint">
        Arrow keys or tap Next · woman voice via your device speech engine
      </p>
    </div>
  );
}

function PitchVisual({ kind }: { kind: Slide["visual"] }) {
  if (kind === "hub") {
    return (
      <div className="pitch-viz pitch-viz--hub">
        <span className="pitch-viz__orbit" />
        <strong>PinSC</strong>
        <div className="pitch-viz__moons">
          <i style={{ "--c": "#1f7a8c" } as CSSProperties}>D</i>
          <i style={{ "--c": "#c9a227" } as CSSProperties}>K</i>
          <i style={{ "--c": "#c45c26" } as CSSProperties}>L</i>
          <i style={{ "--c": "#5c4d3c" } as CSSProperties}>T</i>
        </div>
      </div>
    );
  }

  if (kind === "problem") {
    return (
      <div className="pitch-viz pitch-viz--problem">
        <div className="pitch-viz__card is-dim">Isolated report</div>
        <div className="pitch-viz__card is-dim">No shared map</div>
        <div className="pitch-viz__card is-hot">Need live picture</div>
      </div>
    );
  }

  if (kind === "vision") {
    return (
      <div className="pitch-viz pitch-viz--vision">
        <p>Civic · Safe · Local · Bilingual</p>
        <div className="pitch-viz__ring" />
      </div>
    );
  }

  if (kind === "portals") {
    return (
      <div className="pitch-viz pitch-viz--portals">
        {[
          ["Dilo", "#1f7a8c"],
          ["Kouran", "#c9a227"],
          ["Lari", "#c45c26"],
          ["Trou", "#5c4d3c"],
        ].map(([name, color]) => (
          <div key={name} style={{ borderColor: color, color }}>
            {name}
          </div>
        ))}
      </div>
    );
  }

  if (kind === "benefits") {
    return (
      <div className="pitch-viz pitch-viz--benefits">
        <span>See</span>
        <span>Pin</span>
        <span>Ask</span>
        <span>Route</span>
      </div>
    );
  }

  if (kind === "safety") {
    return (
      <div className="pitch-viz pitch-viz--safety">
        <p>Police / PUC first</p>
        <p>Community tips second</p>
      </div>
    );
  }

  return (
    <div className="pitch-viz pitch-viz--close">
      <strong>PinSC</strong>
      <p>pinsc.vercel.app</p>
    </div>
  );
}
