import { getPack, type Locale } from "./i18n";
import type { ServiceId } from "./services";

export type HelpCharacter = {
  id: ServiceId | "pinsc";
  /** Display name in the chat header */
  name: string;
  /** Short role under the name */
  role: string;
  /** One-letter / emoji-free mark for the avatar */
  mark: string;
  accent: string;
  accentSoft: string;
  /** Opening line when the sheet opens */
  greeting: string;
  /** Voice hint for the model / tips */
  persona: string;
  kin: string;
};

const BASE = {
  pinsc: {
    id: "pinsc" as const,
    name: "Pin",
    mark: "P",
    accent: "#0b3d4a",
    accentSoft: "#7eb8c9",
  },
  water: {
    id: "water" as const,
    name: "Dilo",
    mark: "D",
    accent: "#1f7a8c",
    accentSoft: "#7eb8c9",
  },
  electricity: {
    id: "electricity" as const,
    name: "Couran",
    mark: "C",
    accent: "#c9a227",
    accentSoft: "#e8d48b",
  },
  traffic: {
    id: "traffic" as const,
    name: "Lari",
    mark: "L",
    accent: "#c45c26",
    accentSoft: "#e8a078",
  },
  potholes: {
    id: "potholes" as const,
    name: "Troue",
    mark: "T",
    accent: "#5c4d3c",
    accentSoft: "#b5a48c",
  },
};

export function characterFor(
  service?: ServiceId,
  locale: Locale = "en",
): HelpCharacter {
  const key = service ?? "pinsc";
  const base = BASE[key];
  const copy = getPack(locale).characters[key];
  return {
    ...base,
    role: copy.role,
    greeting: copy.greeting,
    persona: copy.persona,
    kin: copy.kin,
  };
}
