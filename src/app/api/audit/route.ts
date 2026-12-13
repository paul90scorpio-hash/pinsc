import { NextResponse } from "next/server";
import { isAuditEvent, recordAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { SECURITY, clientIp, securityHeaders } from "@/lib/security";

function json(data: unknown, init?: ResponseInit) {
  const res = NextResponse.json(data, init);
  const headers = securityHeaders();
  for (const [key, value] of Object.entries(headers)) {
    res.headers.set(key, value);
  }
  res.headers.set("Cache-Control", "no-store");
  return res;
}

/** Write-only abuse log (IP + time). No public read. */
export async function POST(request: Request) {
  const ip = clientIp(request);
  const limited = await rateLimit(`audit:${ip}`, 30, 60_000);
  if (!limited.ok) {
    const res = json({ error: "Too many requests" }, { status: 429 });
    res.headers.set("Retry-After", String(limited.retryAfterSec));
    return res;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "Invalid body" }, { status: 400 });
  }

  const { event, path, detail } = body as Record<string, unknown>;
  if (!isAuditEvent(event)) {
    return json({ error: "Unknown event" }, { status: 400 });
  }

  // Only allow client-originated session events here.
  if (event !== "legal_accept" && event !== "session_ping") {
    return json({ error: "Event not allowed" }, { status: 403 });
  }

  await recordAudit({
    event,
    ip,
    userAgent: request.headers.get("user-agent"),
    path: typeof path === "string" ? path : undefined,
    detail: typeof detail === "string" ? detail : undefined,
  });

  return json({ ok: true });
}
