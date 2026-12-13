import type { ServiceId } from "@/lib/services";

/** English + Seychelles Creole (Seselwa). More packs can plug in later. */
export type Locale = "en" | "crs";

export type CharacterCopy = {
  role: string;
  greeting: string;
  persona: string;
  kin: string;
};

export type ServiceCopy = {
  label: string;
  tagline: string;
};

export type Dictionary = {
  meta: {
    /** UI label for the switcher, e.g. "English" */
    name: string;
    /** Short code shown on the chip */
    short: string;
  };
  common: {
    close: string;
    cancel: string;
    ask: string;
    askNamed: string; // "{name}"
    report: string;
    reportHere: string;
    loading: string;
    thinking: string;
    open: string;
    openCount: string; // "{count}"
    allServices: string;
    street: string;
    residence: string;
    grade: string;
    photo: string;
    optional: string;
    note: string;
    fullName: string;
    phone: string;
    accountOptional: string;
    fromGps: string;
    officialLine: string;
    submit: string;
    submitting: string;
    suggest: string;
    suggestPhoto: string;
    suggesting: string;
    repostKeep: string;
    repostEyebrow: string;
    anonymousStreet: string;
    residenceRequired: string;
    quickReport: string;
    contactHint: string;
    yourName: string;
    accountPlaceholder: string;
  };
  hub: {
    lead: string;
    hint: string;
    footer: string;
    askPin: string;
    servicesAria: string;
  };
  map: {
    loadError: string;
    decayHint: string;
    gridClaimed: string; // "{count}"
    pickIssue: string;
    pickJam: string;
    readingGps: string;
    gpsFallback: string;
    askChip: string; // "{brand}"
  };
  help: {
    tipsMode: string;
    liveAi: string;
    askPlaceholder: string; // "{name}"
    reachFail: string;
    retry: string;
    /** One-tap: fly the map through open pins (all service portals). */
    tourCta: string;
    tourPrompt: string;
  };
  report: {
    photoError: string;
    suggestError: string;
    nameRequired: string;
    phoneRequired: string;
    rateLimited: string;
    photoTooLarge: string;
    submitFailed: string;
    legalLine: string;
  };
  legal: {
    title: string;
    navLabel: string;
    acceptTitle: string;
    acceptBody: string;
    acceptCta: string;
    readFull: string;
    updated: string;
    sections: {
      aboutTitle: string;
      aboutBody: string;
      notOfficialTitle: string;
      notOfficialBody: string;
      emergencyTitle: string;
      emergencyBody: string;
      accuracyTitle: string;
      accuracyBody: string;
      privacyTitle: string;
      privacyBody: string;
      aiTitle: string;
      aiBody: string;
      conductTitle: string;
      conductBody: string;
      contactTitle: string;
      contactBody: string;
    };
  };
  characters: Record<"pinsc" | ServiceId, CharacterCopy>;
  services: Record<ServiceId, ServiceCopy>;
};
