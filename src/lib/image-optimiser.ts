export type OptimiserPreset = "tile" | "photo" | "hub";

export type OptimiserOptions = {
  /** Longest edge cap. Omit to keep native size. */
  maxEdge?: number;
  /** JPEG quality 0–1. */
  quality?: number;
  /** Unsharp amount 0–1. */
  sharpen?: number;
  /** Contrast multiplier around mid-grey. */
  contrast?: number;
  /** Saturation multiplier. */
  saturate?: number;
};

const PRESETS: Record<OptimiserPreset, Required<OptimiserOptions>> = {
  tile: {
    maxEdge: 512,
    quality: 0.92,
    sharpen: 0.48,
    contrast: 1.14,
    saturate: 1.08,
  },
  photo: {
    maxEdge: 1280,
    quality: 0.84,
    sharpen: 0.38,
    contrast: 1.1,
    saturate: 1.05,
  },
  hub: {
    maxEdge: 1400,
    quality: 0.9,
    sharpen: 0.42,
    contrast: 1.12,
    saturate: 1.1,
  },
};

type Resolved = Required<OptimiserOptions>;

function resolve(
  presetOrOptions: OptimiserPreset | OptimiserOptions = "photo",
): Resolved {
  if (typeof presetOrOptions === "string") {
    return PRESETS[presetOrOptions];
  }
  const base = PRESETS.photo;
  return {
    maxEdge: presetOrOptions.maxEdge ?? base.maxEdge,
    quality: presetOrOptions.quality ?? base.quality,
    sharpen: presetOrOptions.sharpen ?? base.sharpen,
    contrast: presetOrOptions.contrast ?? base.contrast,
    saturate: presetOrOptions.saturate ?? base.saturate,
  };
}

type Source = CanvasImageSource & { width: number; height: number };

/**
 * Resize + clarify an image source into a JPEG data URL.
 * Uses stepwise downscale (clearer than one-shot) then unsharp/contrast/sat.
 */
export async function optimizeToDataUrl(
  source: CanvasImageSource,
  presetOrOptions: OptimiserPreset | OptimiserOptions = "photo",
): Promise<string> {
  const options = resolve(presetOrOptions);
  const { width: sw, height: sh } = readSize(source);
  if (sw < 2 || sh < 2) {
    throw new Error("Image too small to optimise");
  }

  const scale = Math.min(1, options.maxEdge / Math.max(sw, sh));
  const tw = Math.max(1, Math.round(sw * scale));
  const th = Math.max(1, Math.round(sh * scale));

  const canvas = await drawHighQuality(source, sw, sh, tw, th);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable");

  const frame = ctx.getImageData(0, 0, tw, th);
  enhancePixels(frame.data, tw, th, options);
  ctx.putImageData(frame, 0, 0);

  return canvas.toDataURL("image/jpeg", options.quality);
}

/** Optimise a File / Blob (report photos). */
export async function optimizeFile(
  file: Blob,
  presetOrOptions: OptimiserPreset | OptimiserOptions = "photo",
): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    return await optimizeToDataUrl(bitmap, presetOrOptions);
  } finally {
    bitmap.close();
  }
}

/**
 * In-place clarify for an already-mounted <img> (map tiles, hub disc).
 * Requires crossOrigin when the src is remote.
 */
export function optimizeHtmlImage(
  img: HTMLImageElement,
  presetOrOptions: OptimiserPreset | OptimiserOptions = "tile",
): void {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const source = img.currentSrc || img.src;
  if (!source || source.startsWith("data:")) return;
  if (img.dataset.optimisedFor === source) return;
  if (!img.complete || img.naturalWidth < 8 || img.naturalHeight < 8) return;

  void optimizeToDataUrl(img, presetOrOptions)
    .then((dataUrl) => {
      img.dataset.optimisedFor = dataUrl;
      img.src = dataUrl;
    })
    .catch(() => {
      /* CORS / decode — leave original */
    });
}

/** Map-tile helper kept for call sites that expect a sync kickoff. */
export function optimizeTileImage(img: HTMLImageElement): void {
  optimizeHtmlImage(img, "tile");
}

function readSize(source: CanvasImageSource): { width: number; height: number } {
  if (source instanceof HTMLImageElement) {
    return { width: source.naturalWidth || source.width, height: source.naturalHeight || source.height };
  }
  if (source instanceof HTMLCanvasElement) {
    return { width: source.width, height: source.height };
  }
  if (typeof ImageBitmap !== "undefined" && source instanceof ImageBitmap) {
    return { width: source.width, height: source.height };
  }
  const maybe = source as Source;
  return { width: maybe.width || 0, height: maybe.height || 0 };
}

/** Stepwise halving while downscaling — retains more edge detail. */
async function drawHighQuality(
  source: CanvasImageSource,
  sw: number,
  sh: number,
  tw: number,
  th: number,
): Promise<HTMLCanvasElement> {
  const out = document.createElement("canvas");
  out.width = tw;
  out.height = th;

  if (tw >= sw && th >= sh) {
    const ctx = out.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, tw, th);
    return out;
  }

  let curW = sw;
  let curH = sh;
  let cur: CanvasImageSource = source;
  let scratch: HTMLCanvasElement | null = null;

  while (curW / 2 >= tw && curH / 2 >= th) {
    const nextW = Math.max(tw, Math.floor(curW / 2));
    const nextH = Math.max(th, Math.floor(curH / 2));
    const step = document.createElement("canvas");
    step.width = nextW;
    step.height = nextH;
    const ctx = step.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(cur, 0, 0, nextW, nextH);
    scratch = step;
    cur = step;
    curW = nextW;
    curH = nextH;
  }

  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(cur, 0, 0, tw, th);

  if (scratch && cur !== scratch) {
    scratch.width = 0;
    scratch.height = 0;
  }

  return out;
}

function enhancePixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options: Resolved,
): void {
  const { sharpen, contrast, saturate } = options;
  if (sharpen <= 0 && contrast === 1 && saturate === 1) return;

  const copy = new Uint8ClampedArray(data);
  const blur = boxBlur(copy, width, height, 1);

  for (let i = 0; i < data.length; i += 4) {
    let r = copy[i]!;
    let g = copy[i + 1]!;
    let b = copy[i + 2]!;

    if (sharpen > 0) {
      r = r + sharpen * (r - blur[i]!);
      g = g + sharpen * (g - blur[i + 1]!);
      b = b + sharpen * (b - blur[i + 2]!);
    }

    if (contrast !== 1) {
      r = (r - 128) * contrast + 128;
      g = (g - 128) * contrast + 128;
      b = (b - 128) * contrast + 128;
    }

    if (saturate !== 1) {
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = luma + (r - luma) * saturate;
      g = luma + (g - luma) * saturate;
      b = luma + (b - luma) * saturate;
    }

    data[i] = clamp(r);
    data[i + 1] = clamp(g);
    data[i + 2] = clamp(b);
  }
}

/** Separable 3×3 box blur into a new buffer (RGB only). */
function boxBlur(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
): Uint8ClampedArray {
  const tmp = new Float32Array(src.length);
  const out = new Uint8ClampedArray(src.length);
  const extent = radius * 2 + 1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let kx = -radius; kx <= radius; kx += 1) {
        const xx = Math.min(width - 1, Math.max(0, x + kx));
        const i = (y * width + xx) * 4;
        r += src[i]!;
        g += src[i + 1]!;
        b += src[i + 2]!;
      }
      const o = (y * width + x) * 4;
      tmp[o] = r / extent;
      tmp[o + 1] = g / extent;
      tmp[o + 2] = b / extent;
    }
  }

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let ky = -radius; ky <= radius; ky += 1) {
        const yy = Math.min(height - 1, Math.max(0, y + ky));
        const i = (yy * width + x) * 4;
        r += tmp[i]!;
        g += tmp[i + 1]!;
        b += tmp[i + 2]!;
      }
      const o = (y * width + x) * 4;
      out[o] = r / extent;
      out[o + 1] = g / extent;
      out[o + 2] = b / extent;
      out[o + 3] = 255;
    }
  }

  return out;
}

function clamp(value: number): number {
  if (value < 0) return 0;
  if (value > 255) return 255;
  return value | 0;
}
