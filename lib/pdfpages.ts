"use client";

/**
 * Renders the first pages of a PDF to JPEG images in the browser. Used when the contract is not in English or
 * Malay: the readers for other languages take images, not PDFs. Nothing leaves the device here.
 */
export async function pdfToImages(file: File, maxPages = 4, longSide = 1800): Promise<File[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const out: File[] = [];
  const pages = Math.min(doc.numPages, maxPages);
  for (let i = 1; i <= pages; i++) {
    const page = await doc.getPage(i);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(3, longSide / Math.max(base.width, base.height));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvas, viewport }).promise;
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (blob) out.push(new File([blob], `page${i}.jpg`, { type: "image/jpeg" }));
  }
  await doc.cleanup();
  if (!out.length) throw new Error("could not render the PDF");
  return out;
}
