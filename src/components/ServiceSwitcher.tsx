"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { SERVICE_ORDER, SERVICES, type ServiceId } from "@/lib/services";

export function ServiceSwitcher({ active }: { active: ServiceId }) {
  return (
    <nav className="service-switcher" aria-label="Switch report type">
      {SERVICE_ORDER.map((id) => (
        <Link
          key={id}
          href={`/s/${id}`}
          className={id === active ? "switch-pill active" : "switch-pill"}
          style={
            id === active
              ? ({ "--pill-accent": SERVICES[id].accent } as CSSProperties)
              : undefined
          }
        >
          <span className="switch-pill__brand">{SERVICES[id].brand}</span>
          <span className="switch-pill__label">{SERVICES[id].label}</span>
        </Link>
      ))}
    </nav>
  );
}
