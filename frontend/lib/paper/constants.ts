export const PAPER_BUCKET = "lembar-jawaban";
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_PHOTOS_PER_SHEET = 3;
export const MAX_SHEETS_PER_CHECK = 60;
export const MAX_STUDENTS_PER_CHECK = 60;
export const PHOTO_RETENTION_DAYS = 7;
export const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type PhotoType = (typeof ACCEPTED_PHOTO_TYPES)[number];

export const CONSENT_VERSION = "2026-12-10";
export const CONSENT_TEXT = "Saya paham foto berisi tulisan siswa dan diproses oleh layanan pihak ketiga.";

export const OPTION_LETTERS = ["A", "B", "C", "D", "E"];

export type PaperCheckStatus = "disiapkan" | "diproses" | "ditinjau" | "disimpan";
export type SheetStatus = "menunggu" | "diproses" | "selesai" | "gagal";
export type NomorStatus = "benar" | "salah" | "perlu_dicek";

export const NOMOR_STATUS_LABELS: Record<NomorStatus, string> = {
  benar: "Benar",
  salah: "Salah",
  perlu_dicek: "Perlu dicek",
};
