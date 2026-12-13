import type { ServiceId } from "@/lib/services";

type Props = {
  service: ServiceId;
};

/** Exterior aura — all service fills now live inside the white card. */
export function ServiceFeature({ service }: Props) {
  if (
    service === "water" ||
    service === "electricity" ||
    service === "traffic" ||
    service === "potholes"
  ) {
    return null;
  }

  return (
    <span className={`svc-aura svc-aura--${service}`} aria-hidden />
  );
}
