import "server-only";
import type { AiImage } from "@/lib/ai/provider";
import { supabaseServer } from "@/lib/supabase/server";

const BUCKET = "gambar-soal";

export interface QuestionImage extends AiImage {
  url?: string;
}

async function uploadImage(path: string, dataUrl: string) {
  const bytes = Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
  const bucket = supabaseServer.storage.from(BUCKET);
  const { error } = await bucket.upload(path, bytes, { contentType: "image/jpeg" });
  if (error) throw error;
  return bucket.getPublicUrl(path).data.publicUrl;
}

export async function publishQuestionImages(folder: string, images: QuestionImage[], usedIds: Set<string>) {
  const entries = await Promise.all(
    images
      .filter((image) => usedIds.has(image.id))
      .map(async (image) => [image.id, image.url ?? (await uploadImage(`${folder}/${image.id}.jpg`, image.dataUrl))] as const),
  );
  return new Map(entries);
}

export async function downloadQuestionImage(url: string) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) return null;
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    console.error("Question image download failed:", error);
    return null;
  }
}

export async function loadStoredImages(urls: string[]): Promise<QuestionImage[]> {
  const loaded = await Promise.all(
    [...new Set(urls)].map(async (url) => ({ url, bytes: await downloadQuestionImage(url) })),
  );
  return loaded
    .flatMap(({ url, bytes }) => (bytes ? [{ url, dataUrl: `data:image/jpeg;base64,${bytes.toString("base64")}` }] : []))
    .map((image, index) => ({ id: `G${index + 1}`, ...image }));
}
