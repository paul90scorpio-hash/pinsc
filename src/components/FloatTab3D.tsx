"use client";

import Link from "next/link";
import {
  useCallback,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { ElectricFill } from "@/components/ElectricFill";
import { PotholeFill } from "@/components/PotholeFill";
import { ServiceFeature } from "@/components/ServiceFeature";
import { TrafficFill } from "@/components/TrafficFill";
import { WaterFill } from "@/components/WaterFill";
import type { ServiceId } from "@/lib/services";

function cardClass(service: ServiceId): string {
  if (service === "water") return "hub-float__3d hub-float__3d--water";
  if (service === "electricity") return "hub-float__3d hub-float__3d--electric";
  if (service === "traffic") return "hub-float__3d hub-float__3d--traffic";
  if (service === "potholes") return "hub-float__3d hub-float__3d--pothole";
  return "hub-float__3d";
}

type Props = {
  href: string;
  service: ServiceId;
  className: string;
  style?: CSSProperties;
  children: ReactNode;
};

const MAX_TILT = 10;

export function FloatTab3D({
  href,
  service,
  className,
  style,
  children,
}: Props) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, glareX: 50, glareY: 50 });
  const [active, setActive] = useState(false);

  const onPointerMove = useCallback((e: ReactPointerEvent<HTMLAnchorElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 2 * MAX_TILT,
      ry: (px - 0.5) * 2 * MAX_TILT,
      glareX: px * 100,
      glareY: py * 100,
    });
  }, []);

  const reset = useCallback(() => {
    setActive(false);
    setTilt({ rx: 0, ry: 0, glareX: 50, glareY: 50 });
  }, []);

  return (
    <Link
      ref={ref}
      href={href}
      className={`${className}${active ? " is-3d" : ""}`}
      style={
        {
          ...style,
          "--rx": `${tilt.rx}deg`,
          "--ry": `${tilt.ry}deg`,
          "--glare-x": `${tilt.glareX}%`,
          "--glare-y": `${tilt.glareY}%`,
        } as CSSProperties
      }
      onPointerEnter={(e) => {
        setActive(true);
        onPointerMove(e);
      }}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      <ServiceFeature service={service} />
      <span className={cardClass(service)}>
        {service === "water" ? <WaterFill /> : null}
        {service === "electricity" ? <ElectricFill /> : null}
        {service === "traffic" ? <TrafficFill /> : null}
        {service === "potholes" ? <PotholeFill /> : null}
        <span className="hub-float__glare" aria-hidden />
        <span className="hub-float__body">{children}</span>
      </span>
    </Link>
  );
}
