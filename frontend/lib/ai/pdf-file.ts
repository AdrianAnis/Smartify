export const MAX_PDF_BYTES = 10 * 1024 * 1024;

export type PdfFile = { buffer: Uint8Array; name: string; size: number };

export async function readPdfFile(entry: FormDataEntryValue | null, emptyMessage: string): Promise<PdfFile | { error: string }> {
  if (!(entry instanceof File) || entry.size === 0) return { error: emptyMessage };
  if (entry.size > MAX_PDF_BYTES) return { error: "Ukuran file maksimal 10 MB" };
  const buffer = new Uint8Array(await entry.arrayBuffer());
  if (new TextDecoder("latin1").decode(buffer.subarray(0, 5)) !== "%PDF-") {
    return { error: "File harus berupa PDF" };
  }
  return { buffer, name: entry.name, size: entry.size };
}
