import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { extractImages, getDocumentProxy } from "unpdf";
import type { AiImage } from "./provider";

const MAX_PAGES = 30;
const MAX_IMAGES = 5;
const MIN_SIDE = 120;
const MAX_ASPECT_RATIO = 5;
const MAX_SIDE = 768;
const JPEG_QUALITY = 75;

type PdfImage = Awaited<ReturnType<typeof extractImages>>[number];

function isUsable({ width, height }: PdfImage) {
  const shortSide = Math.min(width, height);
  return shortSide >= MIN_SIDE && Math.max(width, height) / shortSide <= MAX_ASPECT_RATIO;
}

async function toDataUrl({ data }: PdfImage) {
  const jpeg = await sharp(data)
    .flatten({ background: "#ffffff" })
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: JPEG_QUALITY })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

export async function extractPdfImages(buffer: Uint8Array): Promise<AiImage[]> {
  try {
    const pdf = await getDocumentProxy(buffer.slice());
    const seen = new Set<string>();
    let largest: PdfImage[] = [];

    for (let page = 1; page <= Math.min(pdf.numPages, MAX_PAGES); page++) {
      for (const image of await extractImages(pdf, page, { format: "png" })) {
        if (!isUsable(image)) continue;
        const hash = createHash("sha1").update(image.data).digest("hex");
        if (seen.has(hash)) continue;
        seen.add(hash);
        largest = [...largest, image].sort((a, b) => b.width * b.height - a.width * a.height).slice(0, MAX_IMAGES);
      }
    }

    return await Promise.all(
      largest.map(async (image, index) => ({ id: `G${index + 1}`, dataUrl: await toDataUrl(image) })),
    );
  } catch (error) {
    console.error("PDF image extraction failed:", error);
    return [];
  }
}
