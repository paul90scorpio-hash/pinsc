import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "PinSC advert",
  description: "PinSC product advert with live dashboard previews.",
};

export default function AdvertPage() {
  return (
    <main
      style={{
        minHeight: "100dvh",
        background: "#041018",
        color: "#f7fbfc",
        display: "grid",
        placeItems: "center",
        padding: "1.25rem",
        gap: "1rem",
      }}
    >
      <div style={{ width: "min(1100px, 100%)" }}>
        <p
          style={{
            margin: "0 0 0.75rem",
            fontFamily: "var(--font-fraunces), Georgia, serif",
            fontSize: "1.5rem",
          }}
        >
          PinSC advert
        </p>
        <video
          controls
          autoPlay
          playsInline
          preload="metadata"
          style={{
            width: "100%",
            borderRadius: "18px",
            background: "#000",
            boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
          }}
        >
          <source src="/media/pinsc-advert.mp4" type="video/mp4" />
        </video>
        <p style={{ margin: "0.85rem 0 0", opacity: 0.65, fontSize: "0.9rem" }}>
          Live hub + Dilo/Kouran map previews · woman voice narration
        </p>
        <p style={{ margin: "0.5rem 0 0" }}>
          <Link href="/" style={{ color: "#7eb8c9" }}>
            Open live app
          </Link>
        </p>
      </div>
    </main>
  );
}
