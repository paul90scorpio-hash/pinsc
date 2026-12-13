import { optimizeFile } from "@/lib/image-optimiser";

/** Compress + clarify a report photo into a small JPEG data URL. */
export async function compressImage(
  file: File,
  maxEdge = 1280,
  quality = 0.84,
): Promise<string> {
  return optimizeFile(file, {
    maxEdge,
    quality,
    sharpen: 0.38,
    contrast: 1.1,
    saturate: 1.05,
  });
}
