import { put } from "@vercel/blob";

function blobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

function parseDataUrl(dataUrl: string): { contentType: string; bytes: Buffer } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\r\n]+)$/i.exec(
    dataUrl,
  );
  if (!match) return null;
  const contentType = match[1].toLowerCase().replace("image/jpg", "image/jpeg");
  const bytes = Buffer.from(match[2].replace(/\s/g, ""), "base64");
  if (bytes.length < 32 || bytes.length > 520_000) return null;
  return { contentType, bytes };
}

/**
 * Persist a client photo.
 * - With Blob token: upload to Vercel Blob.
 * - Local `next dev` without Blob: keep a compact data-URL in the JSON file.
 * - On Vercel without Blob (free tier): skip storing the image so /tmp stays small.
 */
export async function resolvePhotoUrl(
  photoDataUrl: string | undefined,
): Promise<string | undefined> {
  if (!photoDataUrl) return undefined;

  if (!blobConfigured()) {
    if (process.env.VERCEL) return undefined;
    return photoDataUrl;
  }

  const parsed = parseDataUrl(photoDataUrl);
  if (!parsed) return undefined;

  const ext =
    parsed.contentType === "image/png"
      ? "png"
      : parsed.contentType === "image/webp"
        ? "webp"
        : "jpg";

  const blob = await put(`reports/${crypto.randomUUID()}.${ext}`, parsed.bytes, {
    access: "public",
    contentType: parsed.contentType,
    token: process.env.BLOB_READ_WRITE_TOKEN,
  });

  return blob.url;
}
