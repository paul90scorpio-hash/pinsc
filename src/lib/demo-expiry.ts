/**
 * Soft demo lock: after DEMO_EXPIRES_AT the app serves an offline page.
 * On Vercel, next.config bakes expiry = build time + DEMO_TTL_HOURS (default 24).
 * Set DEMO_TTL_HOURS=0 to stay online.
 */

export function getDemoExpiresAt(): string | null {
  const raw = process.env.DEMO_EXPIRES_AT?.trim();
  if (!raw) return null;
  const t = Date.parse(raw);
  if (!Number.isFinite(t)) return null;
  return new Date(t).toISOString();
}

export function isDemoExpired(now = Date.now()): boolean {
  const expires = getDemoExpiresAt();
  if (!expires) return false;
  return now >= Date.parse(expires);
}

export function offlineHtml(expiresAt: string): string {
  const when = new Date(expiresAt).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>PinSC — Demo ended</title>
  <style>
    :root { color-scheme: dark; }
    body {
      margin: 0; min-height: 100dvh; display: grid; place-items: center;
      font-family: Georgia, "Times New Roman", serif;
      background: linear-gradient(165deg, #041e26, #0b3d4a 50%, #123d45);
      color: #f7fbfc; text-align: center; padding: 2rem;
    }
    h1 { font-size: clamp(1.8rem, 5vw, 2.6rem); letter-spacing: -0.03em; margin: 0 0 0.75rem; }
    p { margin: 0; max-width: 28rem; line-height: 1.45; color: rgba(247,251,252,0.78); font-family: system-ui, sans-serif; font-size: 0.95rem; }
    .meta { margin-top: 1.25rem; font-size: 0.8rem; color: rgba(247,251,252,0.45); font-family: system-ui, sans-serif; }
  </style>
</head>
<body>
  <main>
    <h1>PinSC demo is offline</h1>
    <p>This temporary preview ended after 24 hours. Redeploy on Vercel to open a new window, or set <code>DEMO_TTL_HOURS=0</code> for a lasting site.</p>
    <p class="meta">Ended ${when}</p>
  </main>
</body>
</html>`;
}
