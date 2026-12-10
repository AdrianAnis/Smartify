import type { PaperSheet } from "./types";

export function SheetStatusText({ sheet }: { sheet: PaperSheet }) {
  if (sheet.status === "menunggu") return <span>belum diperiksa</span>;
  if (sheet.status === "diproses") return <span>sedang dibaca</span>;
  if (sheet.status === "gagal") {
    return <span className="font-medium text-danger-text">gagal dibaca{sheet.pesanGagal ? `: ${sheet.pesanGagal}` : ""}</span>;
  }
  const unclear = sheet.nomor.filter((item) => item.status === "perlu_dicek").length;
  if (unclear > 0) return <span className="font-medium text-warning-text">{unclear} nomor perlu dicek</span>;
  return <span className="text-success-text">selesai dibaca</span>;
}
