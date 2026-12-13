"use client";

import { useEffect, useRef, useState } from "react";
import { optimizeHtmlImage } from "@/lib/image-optimiser";

/** Higher-res Esri export; clarified on load for the hub disc. */
const MAP_SRC =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export" +
  "?bbox=55.32,-4.86,55.60,-4.52" +
  "&bboxSR=4326&imageSR=4326&size=1400,1400&format=jpg&f=image";

export function SeychellesMapDisc() {
  const imgRef = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (failed) return;
    const img = imgRef.current;
    if (!img) return;

    const run = () => optimizeHtmlImage(img, "hub");
    if (img.complete && img.naturalWidth > 0) run();
    else img.addEventListener("load", run, { once: true });
  }, [failed]);

  return (
    <div className="hub-map" aria-hidden>
      {!failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          className="hub-map__img"
          src={MAP_SRC}
          alt=""
          width={1400}
          height={1400}
          crossOrigin="anonymous"
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <svg className="hub-map__fallback" viewBox="0 0 200 200" aria-hidden>
          <rect width="200" height="200" fill="#0b3d4a" />
          <ellipse cx="100" cy="100" rx="70" ry="70" fill="#145868" />
          <path
            d="M95 55c8-4 22-2 28 8 6 10 4 28-2 40-4 8-2 18 4 24 4 4 2 12-4 14-10 4-24 2-34-6-12-10-18-28-14-42 3-12 10-28 22-38Z"
            fill="#3d9b6e"
            opacity="0.9"
          />
          <path
            d="M130 48c6 2 10 10 8 16-2 4-8 6-12 4-4-4-4-12 0-16 2-2 2-4 4-4Z"
            fill="#2f8a5f"
          />
          <circle
            cx="100"
            cy="100"
            r="88"
            fill="none"
            stroke="rgba(247,251,252,0.2)"
            strokeWidth="2"
          />
        </svg>
      )}
      <span className="hub-map__vignette" />
    </div>
  );
}
