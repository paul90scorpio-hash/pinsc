export type ServiceId = "water" | "electricity" | "traffic" | "potholes";

export type ServiceConfig = {
  id: ServiceId;
  /** Short label on the hub card */
  label: string;
  /** Brand shown on the live map */
  brand: string;
  tagline: string;
  description: string;
  /** CSS accent for cards / pins */
  accent: string;
  accentSoft: string;
  allowResidence: boolean;
  requireContactForResidence: boolean;
  /** Pin from the reporter's device GPS (traffic). Falls back to map tap. */
  locateByGps?: boolean;
  hotline?: { label: string; tel: string };
  gradeLabels: Record<1 | 2 | 3 | 4 | 5, string>;
  notePlaceholder: string;
};

export const SERVICES: Record<ServiceId, ServiceConfig> = {
  water: {
    id: "water",
    label: "Water",
    brand: "Dilo",
    tagline: "Leaks & outages",
    description:
      "Report burst pipes, leaks, and no-water areas. Pins stay 24 hours, then decay — repost if still there.",
    accent: "#1f7a8c",
    accentSoft: "#7eb8c9",
    allowResidence: true,
    requireContactForResidence: true,
    hotline: { label: "Call PUC 4678910", tel: "+2484678910" },
    gradeLabels: {
      1: "Minor drip",
      2: "Small leak",
      3: "Steady flow",
      4: "Major leak",
      5: "Outage / no water",
    },
    notePlaceholder: "e.g. near the bus stop",
  },
  electricity: {
    id: "electricity",
    label: "Electricity",
    brand: "Couran",
    tagline: "Power disruptions",
    description:
      "Report blackouts, sparks, and broken streetlights. Pins stay 24 hours then decay (repost if still there). Three or more pins in one area claim a grid-down zone.",
    accent: "#c9a227",
    accentSoft: "#e8d48b",
    allowResidence: true,
    requireContactForResidence: true,
    hotline: { label: "Call PUC 4678910", tel: "+2484678910" },
    gradeLabels: {
      1: "Flickering",
      2: "Partial outage",
      3: "Area blackout",
      4: "Downed line / sparking",
      5: "Wide outage",
    },
    notePlaceholder: "e.g. whole street dark since 6pm",
  },
  traffic: {
    id: "traffic",
    label: "Traffic",
    brand: "Lari",
    tagline: "Street & congestion",
    description: "Report blocked roads, accidents, and heavy traffic.",
    accent: "#c45c26",
    accentSoft: "#e8a078",
    allowResidence: false,
    requireContactForResidence: false,
    locateByGps: true,
    gradeLabels: {
      1: "Slow moving",
      2: "Heavy traffic",
      3: "Standstill",
      4: "Road blocked",
      5: "Accident / emergency",
    },
    notePlaceholder: "e.g. lane closed near roundabout",
  },
  potholes: {
    id: "potholes",
    label: "Potholes",
    brand: "Troue",
    tagline: "Road surface damage",
    description: "Report potholes and broken road surfaces.",
    accent: "#5c4d3c",
    accentSoft: "#b5a48c",
    allowResidence: false,
    requireContactForResidence: false,
    gradeLabels: {
      1: "Small dip",
      2: "Noticeable hole",
      3: "Deep pothole",
      4: "Cluster / stretch",
      5: "Dangerous to vehicles",
    },
    notePlaceholder: "e.g. middle of lane after rain",
  },
};

export const SERVICE_ORDER: ServiceId[] = [
  "water",
  "electricity",
  "traffic",
  "potholes",
];

export function isServiceId(value: string): value is ServiceId {
  return value in SERVICES;
}
