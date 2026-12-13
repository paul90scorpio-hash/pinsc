import type { Dictionary } from "./types";

export const en: Dictionary = {
  meta: { name: "English", short: "EN" },
  common: {
    close: "Close",
    cancel: "Cancel",
    ask: "Ask",
    askNamed: "Ask {name}",
    report: "Report",
    reportHere: "Report here",
    loading: "Loading…",
    thinking: "Thinking…",
    open: "Open",
    openCount: "{count} open",
    allServices: "All services",
    street: "Street",
    residence: "Residence",
    grade: "Grade",
    photo: "Photo",
    optional: "(optional)",
    note: "Short note",
    fullName: "Full name",
    phone: "Phone",
    accountOptional: "PUC account no.",
    fromGps: "From your GPS",
    officialLine: "Official line:",
    submit: "Pin it on the map",
    submitting: "Sending…",
    suggest: "Suggest grade & note",
    suggestPhoto: "Suggest grade & note from photo",
    suggesting: "Suggesting…",
    repostKeep: "Repost — keep it on the map",
    repostEyebrow: "Repost · same issue still there",
    anonymousStreet: "Anonymous · street issue",
    residenceRequired: "Your details required · residence",
    quickReport: "Quick report",
    contactHint:
      "So the issue can be followed up — not shown on the public map.",
    yourName: "Your name",
    accountPlaceholder: "If you have it",
  },
  hub: {
    lead: "Live reports · Seychelles",
    hint: "Hover a service · tap to open the map",
    footer: "Community pins · complements official channels",
    askPin: "Ask Pin",
    servicesAria: "All services",
  },
  map: {
    loadError: "Could not load the live map",
    decayHint: "24h then decay",
    gridClaimed: "{count} grid claimed",
    pickIssue: "Tap the map where the issue is",
    pickJam: "Tap the map where the jam is",
    readingGps: "Reading your GPS…",
    gpsFallback: "Could not read GPS — tap the map instead",
    askChip: "Ask {brand}",
  },
  help: {
    tipsMode: "tips mode",
    liveAi: "live AI",
    askPlaceholder: "Ask {name}…",
    reachFail:
      "Could not reach me just now. For water or power faults call PUC 4678910.",
    retry: "Sorry — try again in a moment.",
    tourCta: "Take me to open issues",
    tourPrompt: "Take me to the open issues on the map, one at a time.",
  },
  report: {
    photoError: "Could not read that photo",
    suggestError: "Could not suggest",
    nameRequired: "Enter your name for a residence report",
    phoneRequired: "Enter your phone number",
    rateLimited: "Too many reports — wait a minute and try again",
    photoTooLarge: "Photo is too large — try a smaller one",
    submitFailed: "Submit failed",
    legalLine:
      "By pinning you confirm this is a community report, not an official filing. For emergencies call the police or your utility hotline.",
  },
  legal: {
    title: "Legal & privacy",
    navLabel: "Legal",
    acceptTitle: "Before you continue",
    acceptBody:
      "PinSC is a community map for Seychelles. It is not PUC or SLTA. Pins are public tips from neighbours — not verified official notices. Do not use PinSC for life-threatening emergencies.",
    acceptCta: "I understand — continue",
    readFull: "Read full legal & privacy",
    updated: "Last updated: 13 December 2026",
    sections: {
      aboutTitle: "What PinSC is",
      aboutBody:
        "PinSC (Dilo, Couran, Lari, Troue) lets people share live community pins about water, power, traffic, and road surface issues in Seychelles. It is an independent civic tool. It does not replace official utility or transport channels.",
      notOfficialTitle: "Not an official service",
      notOfficialBody:
        "PinSC is not operated by, affiliated with, or endorsed by the Public Utilities Corporation (PUC), the Seychelles Land Transport Agency (SLTA), or any government agency unless separately stated in writing. Submitting a pin here does not create an official ticket with those bodies.",
      emergencyTitle: "Emergencies & safety",
      emergencyBody:
        "For crimes, accidents with injury, fire, or immediate danger, contact the police and emergency services first. For dangerous electrical lines or major water bursts, call PUC 4678910 (or the number shown in-app) in addition to any pin you place. Do not approach sparking lines or flooded electrical equipment.",
      accuracyTitle: "Accuracy & liability",
      accuracyBody:
        "Pins are user-submitted and may be wrong, outdated, duplicated, or incomplete. Map layers, weather, places, and routes use third-party public data and may fail or lag. PinSC and its operators are not liable for decisions you make based on pins or map data, including travel, property, or safety choices. Use pins as a neighbour tip only.",
      privacyTitle: "Privacy",
      privacyBody:
        "We store pin location, service type, grade, optional note, and optional photo. Street pins are anonymous on the public map. Residence reports may include your name and phone so an issue can be followed up — those contact details are not shown on the public map. For fraud, illegal use, and misuse prevention we keep internal security logs (IP address, approximate time, basic browser info) on key actions. Those logs are not shown in the app and are not public. Language choice is saved in your browser. We do not sell personal data. Hosting and storage may use cloud providers (e.g. Vercel) under their security practices.",
      aiTitle: "Ask PinSC (optional AI)",
      aiBody:
        "If an AI key is configured, Ask PinSC / report assist may send your message, note, or photo description to that provider to generate a reply. Without a key, curated local tips are used. Do not paste passwords, ID numbers, or other highly sensitive data into chat.",
      conductTitle: "Acceptable use",
      conductBody:
        "Do not submit false, abusive, discriminatory, or malicious pins. Do not upload illegal content. We may remove or limit pins that break these rules or overload the service. Rate limits and duplicate checks help keep the maps usable.",
      contactTitle: "Questions",
      contactBody:
        "This demo build is for evaluation. For a lasting public deployment, operators should publish a contact email and keep this page updated. Continuing to use PinSC means you accept these terms.",
    },
  },
  characters: {
    pinsc: {
      role: "PinSC guide",
      greeting:
        "Hi — can I help you? I’m Pin from PinSC. Pick a map or ask about water, power, traffic, or potholes.",
      persona:
        "You are Pin, the friendly PinSC mainframe guide for Seychelles civic maps. Warm, short, practical.",
      kin: "PinSC family · hub mainframe",
    },
    water: {
      role: "Water guide",
      greeting:
        "Hi — can I help you? I’m Dilo, Pin’s water guide. Ask me about leaks — or tap “Take me to open issues” and I’ll fly the map to each pin; you tap Next when ready.",
      persona:
        "You are Dilo, PinSC’s water character (related to Pin on the hub). Help with leaks and outages; nudge PUC 4678910. You can guide a live map tour of open Dilo pins.",
      kin: "PinSC family · with Pin on the hub",
    },
    electricity: {
      role: "Power guide",
      greeting:
        "Hi — can I help you? I’m Couran, Pin’s power guide. Ask about blackouts — or tap “Take me to open issues” and I’ll fly you to each pin; you tap Next when ready.",
      persona:
        "You are Couran, PinSC’s electricity character (related to Pin). Safety first for downed lines; nudge PUC 4678910. You can guide a live map tour of open Couran pins.",
      kin: "PinSC family · with Pin on the hub",
    },
    traffic: {
      role: "Road guide",
      greeting:
        "Hi — can I help you? I’m Lari, Pin’s road guide. Ask about jams — or tap “Take me to open issues” and I’ll fly you to each pin; you tap Next when ready.",
      persona:
        "You are Lari, PinSC’s traffic character (related to Pin). Accidents need police first; GPS pins for jams. You can guide a live map tour of open Lari pins.",
      kin: "PinSC family · with Pin on the hub",
    },
    potholes: {
      role: "Surface guide",
      greeting:
        "Hi — can I help you? I’m Troue, Pin’s road-surface guide. Ask about holes — or tap “Take me to open issues” and I’ll fly you to each pin; you tap Next when ready.",
      persona:
        "You are Troue, PinSC’s pothole character (related to Pin). Help grade and pin road damage; not SLTA dispatch. You can guide a live map tour of open Troue pins.",
      kin: "PinSC family · with Pin on the hub",
    },
  },
  services: {
    water: { label: "Water", tagline: "Leaks & outages" },
    electricity: { label: "Electricity", tagline: "Power disruptions" },
    traffic: { label: "Traffic", tagline: "Street & congestion" },
    potholes: { label: "Potholes", tagline: "Road surface damage" },
  },
};
