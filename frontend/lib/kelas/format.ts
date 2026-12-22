export function withoutTrailingPeriod(message: string) {
  return message.replace(/\.+$/, "");
}

export function kelasMeta(kelas: { jenjang: string; mataPelajaran: string | null; tahunAjaran: string }) {
  return [kelas.jenjang, kelas.mataPelajaran, `Tahun ajaran ${kelas.tahunAjaran}`].filter(Boolean).join(", ");
}

export function formatTanggal(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
}

export function formatNilai(value: number | null) {
  if (value === null) return "-";
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(".", ",");
}

export function gabungPath(kode: string) {
  return `/siswa/gabung/${kode}`;
}
