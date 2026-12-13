import { claimDuplicatePin, releaseDuplicatePin } from "./rate-limit";

/** Hard caps shared by the reports API and store. */
export const SECURITY = {
  /** Reject JSON bodies larger than this (chars ≈ bytes for ASCII JSON). */
  maxBodyBytes: 750_000,
  maxPhotoChars: 700_000,
  maxNoteChars: 280,
  /** Cap open pins so free-tier /tmp demos stay light (Neon can raise this later). */
  maxReports: 200,
  /** POST create — per IP. */
  postLimit: 8,
  postWindowMs: 10 * 60 * 1000,
  /** GET list/summary — per IP. */
  getLimit: 90,
  getWindowMs: 60 * 1000,
  /** Same pin spam — per IP. */
  dupWindowMs: 2 * 60 * 1000,
  /** Ask PinSC / report assist — per IP. */
  helpLimit: 20,
  helpWindowMs: 10 * 60 * 1000,
  maxHelpMessageChars: 500,
} as const;

const PHOTO_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\r\n]+$/i;

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 64);
  return "unknown";
}

export function isSafePhotoDataUrl(value: string): boolean {
  if (value.length > SECURITY.maxPhotoChars) return false;
  if (!PHOTO_RE.test(value)) return false;
  // Rough decoded size check — block absurd padding.
  const comma = value.indexOf(",");
  if (comma < 0) return false;
  const b64 = value.slice(comma + 1).replace(/\s/g, "");
  if (b64.length < 32) return false;
  const approxBytes = Math.floor((b64.length * 3) / 4);
  return approxBytes <= 520_000;
}

export function sanitizeNote(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, SECURITY.maxNoteChars);
}

export function isFiniteCoord(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Seychelles bounding box with a small margin. */
export function inSeychelles(lat: number, lng: number): boolean {
  return lat >= -5.1 && lat <= -3.6 && lng >= 55.1 && lng <= 56.1;
}

function dupKey(ip: string, lat: number, lng: number): string {
  return `${ip}:${lat.toFixed(4)},${lng.toFixed(4)}`;
}

/** Block rapid duplicate pins from the same IP at nearly the same spot. */
export async function isDuplicatePin(
  ip: string,
  lat: number,
  lng: number,
): Promise<boolean> {
  const result = await claimDuplicatePin(
    dupKey(ip, lat, lng),
    SECURITY.dupWindowMs,
  );
  return result.duplicate;
}

/** Undo a duplicate claim after a failed create so the user can retry. */
export async function releaseDuplicatePinClaim(
  ip: string,
  lat: number,
  lng: number,
): Promise<void> {
  await releaseDuplicatePin(dupKey(ip, lat, lng));
}

export function securityHeaders(): HeadersInit {
  return {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(self)",
    "Cross-Origin-Resource-Policy": "same-origin",
  };
}
