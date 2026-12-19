import "server-only";
import { extractText, getDocumentProxy } from "unpdf";
import { SourceTextError, toSourceText } from "./source-text";

export async function extractPdfText(buffer: Uint8Array): Promise<string> {
  let text: string;
  try {
    const pdf = await getDocumentProxy(buffer);
    const result = await extractText(pdf, { mergePages: true });
    text = result.text;
  } catch (error) {
    console.error("PDF text extraction failed:", error);
    throw new SourceTextError("File PDF tidak dapat dibaca. Pastikan file tidak rusak atau terkunci password.");
  }

  return toSourceText(
    text,
    "PDF tidak memiliki teks yang bisa dibaca. Kalau PDF-nya hasil scan, pilih Foto halaman dan unggah gambarnya.",
  );
}
