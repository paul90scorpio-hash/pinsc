import type { Metadata } from "next";
import { PitchPresentation } from "@/components/PitchPresentation";

export const metadata: Metadata = {
  title: "PinSC presentation — brief, vision & benefits",
  description:
    "Interactive professional presentation of PinSC for Seychelles civic reporting.",
};

export default function PresentPage() {
  return <PitchPresentation />;
}
