import "server-only";
import { z } from "zod";

const VISION_URL = "https://vision.googleapis.com/v1/images:annotate";
const REQUEST_TIMEOUT_MS = 30_000;

export class VisionError extends Error {}

const responseSchema = z.object({
  responses: z
    .array(
      z.object({
        fullTextAnnotation: z
          .object({
            text: z.string().optional(),
            pages: z.array(z.object({ confidence: z.number().optional() })).optional(),
          })
          .optional(),
        error: z.object({ message: z.string().optional() }).optional(),
      }),
    )
    .length(1),
});

export interface VisionText {
  text: string;
  confidence: number;
}

export function isVisionConfigured() {
  return Boolean(process.env.GOOGLE_CLOUD_VISION_API_KEY);
}

export async function readImageText(bytes: Uint8Array): Promise<VisionText> {
  const apiKey = process.env.GOOGLE_CLOUD_VISION_API_KEY;
  if (!apiKey) throw new VisionError("Layanan pembaca foto belum dikonfigurasi. Hubungi tim Smartify.");

  let response: Response;
  try {
    response = await fetch(VISION_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": apiKey },
      body: JSON.stringify({
        requests: [
          {
            image: { content: Buffer.from(bytes).toString("base64") },
            features: [{ type: "DOCUMENT_TEXT_DETECTION" }],
            imageContext: { languageHints: ["id", "en"] },
          },
        ],
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    console.error("Vision request failed:", error);
    throw new VisionError("Layanan pembaca foto sedang bermasalah. Coba proses lagi sebentar lagi.");
  }

  if (!response.ok) {
    console.error("Vision responded with status", response.status);
    throw new VisionError("Layanan pembaca foto sedang bermasalah. Coba proses lagi sebentar lagi.");
  }

  const parsed = responseSchema.safeParse(await response.json());
  if (!parsed.success) throw new VisionError("Hasil pembaca foto tidak bisa dipakai. Coba proses lagi.");

  const [result] = parsed.data.responses;
  if (result.error) {
    console.error("Vision image error:", result.error.message);
    throw new VisionError("Foto belum terbaca. Coba ambil ulang dengan cahaya yang cukup.");
  }

  const pages = result.fullTextAnnotation?.pages ?? [];
  const confidences = pages.map((page) => page.confidence).filter((value): value is number => typeof value === "number");
  return {
    text: result.fullTextAnnotation?.text?.trim() ?? "",
    confidence: confidences.length > 0 ? Math.min(...confidences) : 1,
  };
}
