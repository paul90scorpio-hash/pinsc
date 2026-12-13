import { Suspense } from "react";
import { notFound } from "next/navigation";
import { LiveMapApp } from "@/components/LiveMapApp";
import { isServiceId, SERVICES, type ServiceId } from "@/lib/services";

type Props = {
  params: Promise<{ service: string }>;
};

export function generateStaticParams() {
  return (Object.keys(SERVICES) as ServiceId[]).map((service) => ({ service }));
}

export async function generateMetadata({ params }: Props) {
  const { service: raw } = await params;
  if (!isServiceId(raw)) return { title: "PinSC" };
  const service = SERVICES[raw];
  return {
    title: `${service.brand} — ${service.tagline} | PinSC`,
    description: service.description,
  };
}

/** Await URL params inside Suspense so Instant Shell / partial prefetch stay valid. */
async function ServiceMap({ params }: Props) {
  const { service: raw } = await params;
  if (!isServiceId(raw)) notFound();
  return <LiveMapApp service={SERVICES[raw]} />;
}

export default function ServicePage({ params }: Props) {
  return (
    <Suspense
      fallback={<div className="map-loading">Opening live map…</div>}
    >
      <ServiceMap params={params} />
    </Suspense>
  );
}
