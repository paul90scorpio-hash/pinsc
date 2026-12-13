"use client";

import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import { optimizeTileImage } from "@/lib/image-optimiser";

/** Toggles overzoom clarity and runs the canvas pass on visible imagery tiles. */
export function TileClarity() {
  const map = useMap();
  const wasOverzoom = useRef(false);

  useEffect(() => {
    const root = map.getContainer();

    const optimizeVisible = () => {
      root
        .querySelectorAll<HTMLImageElement>(
          ".clarity-imagery img.leaflet-tile:not([data-optimised-for])",
        )
        .forEach((img) => optimizeTileImage(img));
    };

    const sync = () => {
      const overzoom = map.getZoom() > 17;
      root.classList.toggle("is-overzoom", overzoom);
      if (overzoom && !wasOverzoom.current) {
        optimizeVisible();
      }
      wasOverzoom.current = overzoom;
    };

    sync();
    map.on("zoomend zoom", sync);
    return () => {
      map.off("zoomend zoom", sync);
      root.classList.remove("is-overzoom");
    };
  }, [map]);

  return null;
}
