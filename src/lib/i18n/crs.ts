import type { Dictionary } from "./types";

/** Seselwa (Seychelles Creole) — first language pack after English. */
export const crs: Dictionary = {
  meta: { name: "Kreol Seselwa", short: "KR" },
  common: {
    close: "Fermen",
    cancel: "Anil",
    ask: "Demann",
    askNamed: "Demann {name}",
    report: "Raport",
    reportHere: "Raport isi",
    loading: "Pe sarz…",
    thinking: "Pe refleksyon…",
    open: "Ouver",
    openCount: "{count} ouver",
    allServices: "Tou servis",
    street: "Semen",
    residence: "Lakaz",
    grade: "Grad",
    photo: "Foto",
    optional: "(opsyonel)",
    note: "Ti not",
    fullName: "Non konple",
    phone: "Telefonn",
    accountOptional: "No. kont PUC",
    fromGps: "Depi ou GPS",
    officialLine: "Liy ofisyel:",
    submit: "Mete pin lo kart",
    submitting: "Pe anvoy…",
    suggest: "Sizere grad ek not",
    suggestPhoto: "Sizere grad ek not depi foto",
    suggesting: "Pe sizere…",
    repostKeep: "Reposte — gard li lo kart",
    repostEyebrow: "Reposte · menm problem ankor la",
    anonymousStreet: "Anonim · problem lo semen",
    residenceRequired: "Ou detay neseser · lakaz",
    quickReport: "Raport rapid",
    contactHint:
      "Pou swivi problem — pa montre lo kart piblik.",
    yourName: "Ou non",
    accountPlaceholder: "Si ou annan li",
  },
  hub: {
    lead: "Raport vivan · Sesel",
    hint: "Pase lo en servis · tap pou ouver kart",
    footer: "Pin kominote · kompleman kanal ofisyel",
    askPin: "Demann Pin",
    servicesAria: "Tou servis",
  },
  map: {
    loadError: "Pa kapab sarz kart vivan",
    decayHint: "24er epi disparèt",
    gridClaimed: "{count} rezo reklame",
    pickIssue: "Tap lo kart kot problem i ete",
    pickJam: "Tap lo kart kot trafik i bloke",
    readingGps: "Pe lir ou GPS…",
    gpsFallback: "Pa kapab lir GPS — tap lo kart pito",
    askChip: "Demann {brand}",
  },
  help: {
    tipsMode: "mod konsèy",
    liveAi: "AI vivan",
    askPlaceholder: "Demann {name}…",
    reachFail:
      "Pa kapab zwenn mwa aster. Pou dilo ouswa kouran, apel PUC 4678910.",
    retry: "Pardon — esey ankor dan en moman.",
    tourCta: "Menm mwa lo problem ouver",
    tourPrompt: "Menm mwa lo problem ouver lo kart, en par en.",
  },
  report: {
    photoError: "Pa kapab lir sa foto",
    suggestError: "Pa kapab sizere",
    nameRequired: "Met ou non pou en raport lakaz",
    phoneRequired: "Met ou nimero telefonn",
    rateLimited: "Tro bokou raport — aten en minit",
    photoTooLarge: "Foto tro gro — esey en pli pti",
    submitFailed: "Anvoya in echwe",
    legalLine:
      "Ler ou pin, ou konfirm sa i en raport kominote, pa en dosye ofisyel. Pou ijans, apel lapolis ouswa ou hotline utilite.",
  },
  legal: {
    title: "Legal ek prive",
    navLabel: "Legal",
    acceptTitle: "Avan ou kontinye",
    acceptBody:
      "PinSC i en kart kominote pour Sesel. I pa PUC ouswa SLTA. Pin i konsy lo vwazen — pa avi ofisyel verifye. Pa servi PinSC pour ijans ki kapab tiye.",
    acceptCta: "Mon konpran — kontinye",
    readFull: "Li tou legal ek prive",
    updated: "Dernye mizajou: 13 Desanm 2026",
    sections: {
      aboutTitle: "Kisa PinSC i ete",
      aboutBody:
        "PinSC (Dilo, Couran, Lari, Troue) permet dimoun pataz pin vivan lo dilo, kouran, trafik, ek sifas semen dan Sesel. I en zouti kominote endepandan. I pa ranplas kanal ofisyel utilite ouswa transport.",
      notOfficialTitle: "Pa en servis ofisyel",
      notOfficialBody:
        "PinSC pa opere par, afilye avek, ouswa aprouve par Public Utilities Corporation (PUC), Seychelles Land Transport Agency (SLTA), ouswa okenn lazans gouverman si pa deklare a lekrir. En pin isi pa kre en tiket ofisyel avek zot.",
      emergencyTitle: "Ijans ek sekirite",
      emergencyBody:
        "Pou krim, aksidan avek blesir, dife, ouswa danze imedya, kontak lapolis ek servis ijans premye. Pou fil kouran danzere ouswa gwo koule dilo, apel PUC 4678910 (ouswa nimero dan app) anplis ou pin. Pa awans lo fil ki pe etensel ouswa ekipman elektrik anba dilo.",
      accuracyTitle: "Prezisyon ek responsabilite",
      accuracyBody:
        "Pin i soti lo itilizater e kapab fo, vye, doub, ouswa enkonple. Kart, meteo, landrwa, ek wout servi done piblik twazyenm e kapab echwe. PinSC ek son operator pa responsab pour desizyon ou pran baze lo pin ouswa done kart. Servi pin zis kouma konsy vwazen.",
      privacyTitle: "Prive",
      privacyBody:
        "Nou garde lokalizasyon pin, tip servis, grad, not opsyonel, ek foto opsyonel. Pin lo semen i anonim lo kart piblik. Raport lakaz kapab enkli ou non ek telefonn pour swivi — sa kontak pa montre lo kart piblik. Pour froud, itilizasyon ilegal, ek move itilizasyon nou garde log sekirite intern (adrès IP, ler aproksimatif, enfomasyon browser de baz) lo aksyon kle. Sa log pa montre dan app e pa piblik. Langaz i garde dan ou browser. Nou pa vann done personel. Hosting kapab servi frouniser nwaz (eg. Vercel).",
      aiTitle: "Demann PinSC (AI opsyonel)",
      aiBody:
        "Si en kle AI i konfigire, Demann PinSC / asistans raport kapab anvoy ou mesaz, not, ouswa deskripsyon foto kot sa frouniser. San kle, tip lokal i servi. Pa kole password, nimero ID, ouswa done tre sansib dan chat.",
      conductTitle: "Bon itilizasyon",
      conductBody:
        "Pa anvoy pin fo, abizif, diskriminatwar, ouswa malveyan. Pa upload kontni ilegal. Nou kapab retire ouswa limite pin ki kase sa regle ouswa surcharge servis. Limit vitès ek anti-doub ede garde kart itilizab.",
      contactTitle: "Kesyon",
      contactBody:
        "Sa build demo i pour evalyasyon. Pou en sit piblik dirab, operator ti dwat pibliye en email kontak ek met sa paz a jour. Kontinye servi PinSC i vedir ou aksepte sa term.",
    },
  },
  characters: {
    pinsc: {
      role: "Gid PinSC",
      greeting:
        "Allo — eski mon kapab ed ou? Mwan Pin depi PinSC. Swazir en kart ouswa demann mwa lo dilo, kouran, trafik, ouswa trou.",
      persona:
        "Ou se Pin, gid freñdli PinSC (mainframe) pour kart kominote Sesel. Kourt, sere, pratik. Reponn an Kreol Seselwa.",
      kin: "Fanmiy PinSC · mainframe lo hub",
    },
    water: {
      role: "Gid dilo",
      greeting:
        "Allo — eski mon kapab ed ou? Mwan Dilo, gid dilo Pin. Demann mwa lo koule — ouswa tap “Menm mwa lo problem ouver” pou vol lo kart; ou tap Next pou pase.",
      persona:
        "Ou se Dilo, karakter dilo PinSC (avek Pin lo hub). Ed lo koule ek panndilo; rapel PUC 4678910. Ou kapab gid en tour lo pin Dilo. Reponn an Kreol Seselwa.",
      kin: "Fanmiy PinSC · avek Pin lo hub",
    },
    electricity: {
      role: "Gid kouran",
      greeting:
        "Allo — eski mon kapab ed ou? Mwan Couran, gid kouran Pin. Demann lo nwar — ouswa tap “Menm mwa lo problem ouver” pou vol lo kart; ou tap Next pou pase.",
      persona:
        "Ou se Couran, karakter kouran PinSC (avek Pin). Sekirite premye pour fil tonbe; rapel PUC 4678910. Ou kapab gid en tour lo pin Couran. Reponn an Kreol Seselwa.",
      kin: "Fanmiy PinSC · avek Pin lo hub",
    },
    traffic: {
      role: "Gid semen",
      greeting:
        "Allo — eski mon kapab ed ou? Mwan Lari, gid semen Pin. Demann lo trafik — ouswa tap “Menm mwa lo problem ouver” pou vol lo kart; ou tap Next pou pase.",
      persona:
        "Ou se Lari, karakter trafik PinSC (avek Pin). Aksidan — apel lapolis premye; pin GPS pour blokaz. Ou kapab gid en tour lo pin Lari. Reponn an Kreol Seselwa.",
      kin: "Fanmiy PinSC · avek Pin lo hub",
    },
    potholes: {
      role: "Gid sifas semen",
      greeting:
        "Allo — eski mon kapab ed ou? Mwan Troue, gid sifas semen Pin. Demann lo trou — ouswa tap “Menm mwa lo problem ouver” pou vol lo kart; ou tap Next pou pase.",
      persona:
        "Ou se Troue, karakter sifas semen PinSC (avek Pin). Ed grad ek pin domaz semen; pa SLTA. Ou kapab gid en tour lo pin Troue. Reponn an Kreol Seselwa.",
      kin: "Fanmiy PinSC · avek Pin lo hub",
    },
  },
  services: {
    water: { label: "Dilo", tagline: "Koule ek panndilo" },
    electricity: { label: "Couran", tagline: "Problem kouran" },
    traffic: { label: "Trafik", tagline: "Semen ek konzestyon" },
    potholes: { label: "Troue", tagline: "Domaz lo semen" },
  },
};
