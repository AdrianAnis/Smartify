import "server-only";
import { readImageText } from "./google-vision";
import { SourceTextError, toSourceText } from "./source-text";

const MIN_PHOTO_TEXT_CHARS = 30;

export async function extractPhotosText(photos: Uint8Array[]): Promise<string> {
  const results = await Promise.all(photos.map((photo) => readImageText(photo)));

  const unreadable = results.findIndex((result) => result.text.replace(/\s+/g, "").length < MIN_PHOTO_TEXT_CHARS);
  if (unreadable !== -1) {
    throw new SourceTextError(
      `Foto ke-${unreadable + 1} belum terbaca. Ambil ulang dengan cahaya cukup dan seluruh halaman terlihat jelas.`,
    );
  }

  return toSourceText(
    results.map((result) => result.text).join("\n\n"),
    "Tulisan di foto terlalu sedikit untuk dibuat soal. Tambahkan foto halaman materi lainnya.",
  );
}
