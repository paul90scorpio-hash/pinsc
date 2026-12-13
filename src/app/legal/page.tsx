import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Legal & privacy — PinSC",
  description:
    "Disclaimer, privacy, and safety terms for PinSC community maps in Seychelles.",
  robots: { index: true, follow: true },
};

export default function LegalRoute() {
  return <LegalPage />;
}
