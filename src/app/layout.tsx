import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import { LegalGate } from "@/components/LegalGate";
import "./globals.css";

const display = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const sans = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PinSC — Live civic reports for Seychelles",
  description:
    "Community maps for water leaks, power disruptions, traffic, and potholes in Seychelles.",
};

export const viewport: Viewport = {
  themeColor: "#0b3d4a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} h-full`}>
      <body className="min-h-full antialiased">
        <LanguageProvider>
          {children}
          <LegalGate />
        </LanguageProvider>
      </body>
    </html>
  );
}
