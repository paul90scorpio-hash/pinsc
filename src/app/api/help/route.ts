import { generateObject, generateText } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAudit } from "@/lib/audit";
import { freeAiStatus, getFreeAiModel } from "@/lib/free-ai";
import {
  assistFallback,
  chatFallbackReply,
  systemPrompt,
} from "@/lib/help-tips";
import { buildEnrichedMapBriefing } from "@/lib/map-briefing";
import {
  buildMapTour,
  buildMapTourEnriched,
  tourIntroLine,
  wantsMapTour,
} from "@/lib/map-tour";
import { rateLimit } from "@/lib/rate-limit";
import {
  SECURITY,
  clientIp,
  isSafePhotoDataUrl,
  sanitizeNote,
  securityHeaders,
} from "@/lib/security";
import { SERVICES, isServiceId, type ServiceId } from "@/lib/services";
import { listReports } from "@/lib/store";

const assistSchema = z.object({
  grade: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
  note: z.string().max(280),
  tip: z.string().max(280),
});

function json(data: unknown, init?: ResponseInit) {
  const res = NextResponse.json(data, init);
  const headers = securityHeaders();
  for (const [key, value] of Object.entries(headers)) {
    res.headers.set(key, value);
  }
  return res;
}

function tooMany(retryAfterSec: number) {
  const res = json(
    { error: "Too many help requests — try again shortly" },
    { status: 429 },
  );
  res.headers.set("Retry-After", String(retryAfterSec));
  return res;
}

/** Free-tier status: which provider is wired (no secrets). */
export async function GET() {
  const status = freeAiStatus();
  return json({
    ready: status.ready,
    provider: status.provider,
    mode: status.ready ? "ai" : "tips",
    hint: status.hint,
  });
}

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limited = await rateLimit(
    `help:${ip}`,
    SECURITY.helpLimit,
    SECURITY.helpWindowMs,
  );
  if (!limited.ok) return tooMany(limited.retryAfterSec);

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > SECURITY.maxBodyBytes) {
    return json({ error: "Payload too large" }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return json({ error: "Invalid body" }, { status: 400 });
  }

  const {
    mode,
    service: serviceRaw,
    message,
    note,
    photoDataUrl,
    locale: localeRaw,
    forceTour,
  } = body as Record<string, unknown>;

  if (mode !== "chat" && mode !== "assist") {
    return json({ error: "mode must be chat or assist" }, { status: 400 });
  }

  void recordAudit({
    event: "help_request",
    ip,
    userAgent: request.headers.get("user-agent"),
    path: "/api/help",
    detail: mode,
  });

  const locale =
    localeRaw === "crs" || localeRaw === "en" ? localeRaw : "en";

  let service: ServiceId | undefined;
  if (serviceRaw != null) {
    if (typeof serviceRaw !== "string" || !isServiceId(serviceRaw)) {
      return json({ error: "Unknown service" }, { status: 400 });
    }
    service = serviceRaw;
  }

  const model = getFreeAiModel();
  const provider = freeAiStatus().provider;

  if (mode === "chat") {
    if (typeof message !== "string" || !message.trim()) {
      return json({ error: "Message required" }, { status: 400 });
    }
    const text = message.trim().slice(0, SECURITY.maxHelpMessageChars);

    let mapBriefing = "LIVE MAP STATUS: unavailable.";
    let tour: ReturnType<typeof buildMapTour> = [];
    try {
      const reports = await listReports(service);
      // Public OSM places + Open-Meteo weather (no paid Google Maps).
      mapBriefing = await buildEnrichedMapBriefing(reports, service);
      // Same fly-to tour on Dilo, Couran, Lari, and Troue (and hub when scoped).
      if (forceTour === true || wantsMapTour(text)) {
        tour = await buildMapTourEnriched(reports, service);
      }
    } catch {
      mapBriefing =
        "LIVE MAP STATUS: could not load pins. Answer with safety tips only; say you cannot see the map right now.";
    }

    const withTourHint = (reply: string) => {
      if (tour.length === 0) return reply;
      const intro = tourIntroLine(tour, service);
      if (
        reply.toLowerCase().includes("tap next") ||
        reply.toLowerCase().includes("one at a time")
      ) {
        return reply;
      }
      return `${reply.trim()}\n\n${intro}`;
    };

    if (!model) {
      return json({
        reply: withTourHint(chatFallbackReply(service, text, mapBriefing)),
        source: "tips" as const,
        provider: null,
        mapAware: true,
        tour,
      });
    }

    try {
      const { text: reply } = await generateText({
        model,
        system: systemPrompt(service, mapBriefing, locale),
        prompt: [
          "User question:",
          text,
          "",
          tour.length > 0
            ? `The app will fly the map to each of ${tour.length} pins. The user advances with Next (no auto-timer). Keep your reply short and tell them to tap Next.`
            : "If this is about live issues on the map, answer using LIVE MAP STATUS only.",
        ].join("\n"),
      });
      return json({
        reply: withTourHint(
          reply.trim() || chatFallbackReply(service, text, mapBriefing),
        ),
        source: "ai" as const,
        provider,
        mapAware: true,
        tour,
      });
    } catch {
      return json({
        reply: withTourHint(chatFallbackReply(service, text, mapBriefing)),
        source: "tips" as const,
        provider: null,
        mapAware: true,
        tour,
      });
    }
  }

  // assist
  if (!service) {
    return json({ error: "Service required for assist" }, { status: 400 });
  }

  const safeNote =
    typeof note === "string" ? sanitizeNote(note) : undefined;
  const hasPhoto =
    typeof photoDataUrl === "string" && isSafePhotoDataUrl(photoDataUrl);

  if (typeof photoDataUrl === "string" && photoDataUrl.length > 0 && !hasPhoto) {
    return json({ error: "Photo too large or invalid" }, { status: 400 });
  }

  if (!model) {
    return json({
      ...assistFallback(service, safeNote, hasPhoto),
      source: "tips" as const,
      provider: null,
    });
  }

  const labels = SERVICES[service].gradeLabels;
  const gradeGuide = ([1, 2, 3, 4, 5] as const)
    .map((g) => `${g}=${labels[g]}`)
    .join(", ");

  try {
    const { object } = await generateObject({
      model,
      schema: assistSchema,
      system: [
        systemPrompt(service, undefined, locale),
        "Suggest a report grade (1-5), a short map note, and one safety tip.",
        `Grade scale: ${gradeGuide}.`,
        "Do not invent locations. Note max 120 chars. Tip max 160 chars.",
        "Never ask for or include personal contact details.",
        locale === "crs"
          ? "Write note and tip in Seychelles Creole (Kreol Seselwa)."
          : "Write note and tip in English.",
      ].join("\n"),
      prompt: [
        `Service: ${service} (${SERVICES[service].brand}).`,
        safeNote ? `User note draft: ${safeNote}` : "No note yet.",
        hasPhoto
          ? "User attached a photo (not shown to you) — assume visual evidence exists."
          : "No photo attached.",
        "Return grade, note, and tip.",
      ].join("\n"),
    });

    return json({
      grade: object.grade,
      note: sanitizeNote(object.note).slice(0, 280),
      tip: object.tip.trim().slice(0, 280),
      source: "ai" as const,
      provider,
    });
  } catch {
    return json({
      ...assistFallback(service, safeNote, hasPhoto),
      source: "tips" as const,
      provider: null,
    });
  }
}
