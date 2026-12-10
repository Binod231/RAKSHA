/**
 * A quick look at a photo of a contract before it is sent, to say "too dark", "blurry" and so on while the worker can
 * still retake it. It only warns. It never blocks an upload, and it cannot tell whether a page is cut off.
 */
export type PhotoIssue = "dark" | "bright" | "blurry" | "small";

// blurry: sharp sample pages measure 1600-2400 on this scale, the same pages blurred by 2 px measure about 50.
export const THRESHOLDS = { dark: 70, bright: 225, blurry: 120, smallPx: 1000 } as const;

/** Mean brightness 0..255 and the variance of the Laplacian (low = few sharp edges = blurry), on a grey image. */
export function measure(gray: ArrayLike<number>, w: number, h: number) {
  let sum = 0;
  for (let i = 0; i < w * h; i++) sum += gray[i];
  const mean = sum / (w * h);
  let n = 0;
  let s = 0;
  let s2 = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
      s += lap;
      s2 += lap * lap;
      n++;
    }
  }
  const variance = n ? s2 / n - (s / n) ** 2 : 0;
  return { mean, sharpness: variance };
}

export function assess(gray: ArrayLike<number>, w: number, h: number, originalMaxSide: number): PhotoIssue[] {
  const { mean, sharpness } = measure(gray, w, h);
  const out: PhotoIssue[] = [];
  if (mean < THRESHOLDS.dark) out.push("dark");
  if (mean > THRESHOLDS.bright) out.push("bright");
  if (sharpness < THRESHOLDS.blurry) out.push("blurry");
  if (originalMaxSide < THRESHOLDS.smallPx) out.push("small");
  return out;
}

export const PHOTO_ADVICE: Record<PhotoIssue, { ne: string; en: string }> = {
  dark: { ne: "फोटो अँध्यारो छ। बत्ती वा उज्यालो ठाउँमा खिच्नुहोस्।", en: "The photo is dark. Take it near a light or window." },
  bright: { ne: "फोटो धेरै चम्किलो छ। प्रकाश कागजमा सिधा नपर्ने गरी खिच्नुहोस्।", en: "The photo is too bright. Avoid glare on the paper." },
  blurry: { ne: "फोटो धमिलो हुन सक्छ। फोन स्थिर राखेर फेरि खिच्नुहोस्।", en: "The photo may be blurry. Hold the phone steady and take it again." },
  small: { ne: "फोटो सानो छ। कागजको नजिकबाट खिच्नुहोस्।", en: "The photo is small. Move closer to the paper." },
};

/** Browser only: look at an image file and return what is wrong with it, if anything. */
export async function checkPhoto(file: File): Promise<PhotoIssue[]> {
  if (!file.type.startsWith("image/")) return [];
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 480 / bmp.width);
    const w = Math.max(8, Math.round(bmp.width * scale));
    const h = Math.max(8, Math.round(bmp.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(bmp, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h).data;
    const gray = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) gray[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
    return assess(gray, w, h, Math.max(bmp.width, bmp.height));
  } catch {
    return []; // a check that fails must never get in the way of the upload
  }
}
