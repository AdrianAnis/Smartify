import "server-only";
import { extractText, getDocumentProxy } from "unpdf";

export const MAX_SOURCE_TEXT_CHARS = 60_000;
const MIN_TEXT_CHARS = 200;

export class PdfTextError extends Error {}

export async function extractPdfText(buffer: Uint8Array): Promise<string> {
  let text: string;
  try {
    const pdf = await getDocumentProxy(buffer);
    const result = await extractText(pdf, { mergePages: true });
    text = result.text;
  } catch (error) {
    console.error("PDF text extraction failed:", error);
    throw new PdfTextError("File PDF tidak dapat dibaca. Pastikan file tidak rusak atau terkunci password.");
  }

  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length < MIN_TEXT_CHARS) {
    throw new PdfTextError(
      "PDF tidak memiliki teks yang bisa dibaca. Dokumen hasil scan belum didukung, unggah PDF yang bisa dipilih teksnya.",
    );
  }

  return normalized.slice(0, MAX_SOURCE_TEXT_CHARS);
}
