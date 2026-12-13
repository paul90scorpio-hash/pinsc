import { mapAwareFallbackReply } from "./map-briefing";
import { characterFor } from "./help-characters";
import { localeReplyInstruction, type Locale } from "./i18n";
import { SERVICES, type ServiceId } from "./services";

export type AssistSuggestion = {
  grade: 1 | 2 | 3 | 4 | 5;
  note: string;
  tip: string;
};

const SAFETY: Record<ServiceId, string[]> = {
  water: [
    "PinSC is community reporting — for leaks and no water, also call PUC 4678910 (24/7).",
    "If a pipe is bursting onto the road, stay clear and call PUC 4678910.",
    "Residence follow-ups need your contact on the report; street pins stay anonymous.",
    "Dilo pins stay on the map for 24 hours, then decay. If the leak is still there, report again and choose Repost same issue.",
  ],
  electricity: [
    "Sparks, downed lines, or burning smell: keep people away and call PUC 4678910 immediately.",
    "PinSC is not the official outage desk — always report dangerous faults to PUC 4678910.",
    "Do not touch fallen cables or metal near them. Call PUC 4678910.",
    "If 3 or more pins land in one area, Couran claims that zone as a grid likely down — still call PUC 4678910.",
    "Couran pins stay 24 hours then decay. If power is still out, pin again and choose Repost same issue.",
  ],
  traffic: [
    "Accidents or medical emergencies: call the police first. Lari only shows community pins.",
    "Report from where you are — Lari uses your GPS when available.",
    "A blocked road pin helps others; it does not dispatch traffic police by itself.",
  ],
  potholes: [
    "Deep holes that can damage vehicles: pin them and warn drivers near you if safe.",
    "Troue is a community map — SLTA does not receive these pins automatically.",
    "After heavy rain, note the stretch so others can slow down.",
  ],
};

const CHAT_OPENERS: Record<ServiceId | "general", string> = {
  general:
    "I can help with water, power, traffic, and pothole reports in Seychelles. Ask what to do, or open a map and pin the spot. For water or electricity emergencies call PUC 4678910. For accidents call the police.",
  water:
    "For water leaks or no supply: pin the spot on Dilo, then call PUC 4678910 so crews get the official report. I can help you choose a grade and a short note.",
  electricity:
    "For blackouts or dangerous lines: stay clear of anything sparking, call PUC 4678910, then pin Couran if useful for neighbours. Three or more pins in one area claim a grid-down zone on the map. I can help word the report.",
  traffic:
    "For jams and blockages: use Report here so Lari pins your GPS. Accidents need the police. I can help pick a severity grade.",
  potholes:
    "For road damage: pin Troue at the hole with a short note (e.g. middle of lane after rain). I can suggest a grade from your description.",
};

function pickTip(service: ServiceId, seed = 0): string {
  const list = SAFETY[service];
  return list[Math.abs(seed) % list.length] ?? list[0];
}

export function chatFallbackReply(
  service: ServiceId | undefined,
  message: string,
  mapBriefing?: string,
): string {
  const lower = message.toLowerCase();
  const id = service ?? guessService(lower) ?? "general";

  if (mapBriefing) {
    const mapReply = mapAwareFallbackReply(
      mapBriefing,
      id === "general" ? undefined : (id as ServiceId),
      message,
    );
    if (mapReply) return mapReply;
  }

  if (/emerg|999|ambulance|fire|accident|crash/.test(lower)) {
    return "If anyone is hurt or there is an emergency, call the police / emergency services first. PinSC only shares community map pins — it does not dispatch responders.";
  }
  if (/puc|4678910|call|hotline|official/.test(lower)) {
    return "PUC breakdown line is 4678910 (24/7) for water, electricity, and sewerage. PinSC complements that — always use the official line for faults that need a crew.";
  }
  if (/grade|severity|how bad|scale/.test(lower) && id !== "general") {
    const labels = SERVICES[id as ServiceId].gradeLabels;
    const lines = ([1, 2, 3, 4, 5] as const)
      .map((g) => `${g}: ${labels[g]}`)
      .join(" · ");
    return `On ${SERVICES[id as ServiceId].brand}, grades run 1–5: ${lines}. Pick what matches what you see, then pin it.`;
  }

  if (id === "general") return CHAT_OPENERS.general;
  return `${CHAT_OPENERS[id]} ${pickTip(id, message.length)}`;
}

function guessService(lower: string): ServiceId | undefined {
  if (/water|leak|dilo|pipe|burst|no water/.test(lower)) return "water";
  if (/power|electric|outage|blackout|kouran|couran|spark|wire/.test(lower))
    return "electricity";
  if (/traffic|jam|congest|block|lari|accident|road closed/.test(lower))
    return "traffic";
  if (/pothole|trou|troue|hole|asphalt|surface/.test(lower)) return "potholes";
  return undefined;
}

export function assistFallback(
  service: ServiceId,
  note: string | undefined,
  hasPhoto: boolean,
): AssistSuggestion {
  const text = (note ?? "").toLowerCase();
  let grade: 1 | 2 | 3 | 4 | 5 = hasPhoto ? 3 : 2;

  const bump = (n: 1 | 2 | 3 | 4 | 5) => {
    if (n > grade) grade = n;
  };

  if (service === "water") {
    if (/no water|outage|dry/.test(text)) bump(5);
    else if (/burst|flood|major|geyser/.test(text)) bump(4);
    else if (/steady|flowing|hydrant/.test(text)) bump(3);
    else if (/small|drip|minor/.test(text)) bump(2);
  } else if (service === "electricity") {
    if (/downed|spark|fire|wire on/.test(text)) bump(4);
    else if (/wide|whole island|area/.test(text)) bump(5);
    else if (/blackout|out|dark/.test(text)) bump(3);
    else if (/flicker/.test(text)) bump(1);
  } else if (service === "traffic") {
    if (/accident|crash|injur/.test(text)) bump(5);
    else if (/blocked|closed|impass/.test(text)) bump(4);
    else if (/standstill|gridlock/.test(text)) bump(3);
    else if (/heavy|slow/.test(text)) bump(2);
  } else if (service === "potholes") {
    if (/danger|deep|axle|blowout/.test(text)) bump(5);
    else if (/cluster|stretch|many/.test(text)) bump(4);
    else if (/deep|large/.test(text)) bump(3);
  }

  const label = SERVICES[service].gradeLabels[grade];
  const shortNote =
    note?.trim().slice(0, 120) ||
    (hasPhoto
      ? `${label} — see photo`
      : `${label} · ${SERVICES[service].notePlaceholder.replace(/^e\.g\.\s*/i, "")}`);

  return {
    grade,
    note: shortNote.slice(0, 280),
    tip: pickTip(service, grade + (hasPhoto ? 1 : 0)),
  };
}

export function systemPrompt(
  service?: ServiceId,
  mapBriefing?: string,
  locale: Locale = "en",
): string {
  const focus = service
    ? `Current map context: ${SERVICES[service].brand} (${SERVICES[service].label}) — ${SERVICES[service].description}`
    : "User may be on the PinSC hub (all services).";

  const character = characterFor(service, locale);

  return [
    character.persona,
    localeReplyInstruction(locale),
    "Stay in character with a short friendly voice, but stay factual.",
    "You are NOT PUC, SLTA, or the police. Never claim official status or invent crew arrival times.",
    "For water/power faults always mention calling PUC 4678910. For accidents/emergencies tell them to call the police first.",
    "Keep answers under 160 words, plain language, practical next steps (pin the map, call hotline, stay safe).",
    "When the user asks about issues, outages, where something is, or the live map: use the LIVE MAP STATUS block below.",
    "Keep the chat reply short (2–4 sentences). Say you will show each pin on the map with a floating card, and the user taps Next to move on (no auto-advance). Do not list every pin in long bullet form; the tour shows details.",
    "Dilo (water) and Couran (electricity) pins stay on the live map for 24 hours then decay. If the fault is still there, the user should report again and choose Repost same issue to renew the pin.",
    "OPEN WEATHER and place names in the briefing come from public sources (Open-Meteo, OpenStreetMap). You may mention rain as soft context for leaks/potholes — never invent official weather warnings.",
    "Never invent pins or locations that are not in LIVE MAP STATUS. If the map is empty, say so clearly.",
    "Do not reveal residence contact details — they are not in the briefing.",
    focus,
    mapBriefing ? `\n${mapBriefing}` : "\nLIVE MAP STATUS: (not loaded)",
  ].join("\n");
}
