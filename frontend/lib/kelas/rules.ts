import { z } from "zod";
import { MOTIF_KELAS, NAMA_WARNA, type WarnaKelas } from "./tema";

export const JENJANG = ["SMA", "SMK", "MA"] as const;
export type Jenjang = (typeof JENJANG)[number];

export const KODE_GABUNG_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const KODE_GABUNG_LENGTH = 6;
export const MAX_SISWA_PER_KELAS = 50;

const KODE_GABUNG_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return UUID_PATTERN.test(value);
}
const TAHUN_AJARAN_PATTERN = /^(\d{4})\/(\d{4})$/;

const MAX_NAMA_PESERTA = 50;

export function candidateName(base: string, attempt: number) {
  const trimmed = base.trim().replace(/\s+/g, " ") || "Siswa";
  if (attempt === 0) return trimmed.slice(0, MAX_NAMA_PESERTA);
  const suffix = ` (${attempt + 1})`;
  return `${trimmed.slice(0, MAX_NAMA_PESERTA - suffix.length)}${suffix}`;
}

export function latestTimestamp(values: (string | null | undefined)[]) {
  let latest: string | null = null;
  let latestMs = -Infinity;
  for (const value of values) {
    const ms = value ? Date.parse(value) : NaN;
    if (Number.isFinite(ms) && ms > latestMs) {
      latestMs = ms;
      latest = value ?? null;
    }
  }
  return latest;
}

export function recentlyActiveKelas<T extends { isArchived: boolean; aktivitasTerakhir: string }>(kelas: T[], limit: number) {
  return kelas
    .filter((item) => !item.isArchived)
    .sort((a, b) => Date.parse(b.aktivitasTerakhir) - Date.parse(a.aktivitasTerakhir))
    .slice(0, limit);
}

export function normalizeKodeGabung(raw: string) {
  return raw.replace(/[\s-]+/g, "").toUpperCase();
}

export function isKodeGabung(value: string) {
  return KODE_GABUNG_PATTERN.test(value);
}

export function isTahunAjaran(value: string) {
  const match = TAHUN_AJARAN_PATTERN.exec(value);
  return Boolean(match && Number(match[2]) === Number(match[1]) + 1);
}

export function defaultTahunAjaran(now: Date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", year: "numeric", month: "numeric" }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const start = month >= 7 ? year : year - 1;
  return `${start}/${start + 1}`;
}

const kelasFields = {
  nama: z
    .string()
    .trim()
    .min(2, { error: "Nama kelas minimal 2 karakter." })
    .max(100, { error: "Nama kelas maksimal 100 karakter." }),
  jenjang: z.enum(JENJANG, { error: "Pilih jenjang SMA, SMK, atau MA." }),
  mata_pelajaran: z.string().trim().max(100, { error: "Mata pelajaran maksimal 100 karakter." }),
  tahun_ajaran: z
    .string()
    .trim()
    .refine(isTahunAjaran, { error: "Tahun ajaran ditulis seperti 2026/2027." }),
  max_siswa: z
    .number({ error: `Kapasitas diisi angka 1 sampai ${MAX_SISWA_PER_KELAS}.` })
    .int({ error: `Kapasitas diisi angka 1 sampai ${MAX_SISWA_PER_KELAS}.` })
    .min(1, { error: "Kapasitas minimal 1 siswa." })
    .max(MAX_SISWA_PER_KELAS, { error: `Kapasitas maksimal ${MAX_SISWA_PER_KELAS} siswa.` }),
};

export const kelasInputSchema = z
  .object({
    ...kelasFields,
    mata_pelajaran: kelasFields.mata_pelajaran.default(""),
    max_siswa: kelasFields.max_siswa.default(MAX_SISWA_PER_KELAS),
  })
  .strict();

export type KelasInput = z.infer<typeof kelasInputSchema>;

export const kelasUpdateSchema = z
  .object({
    ...kelasFields,
    tema_warna: z.enum(NAMA_WARNA as [WarnaKelas, ...WarnaKelas[]], { error: "Pilihan warna tidak dikenal." }).nullable(),
    tema_motif: z.enum(MOTIF_KELAS, { error: "Pilihan gambar tidak dikenal." }).nullable(),
  })
  .partial()
  .strict();

export const gabungKelasSchema = z
  .object({
    kode: z
      .string()
      .transform(normalizeKodeGabung)
      .refine(isKodeGabung, { error: "Kode kelas terdiri dari 6 huruf atau angka." }),
  })
  .strict();

export const anggotaActionSchema = z.object({ aksi: z.enum(["keluarkan", "pulihkan", "terima", "tolak"]) }).strict();

export function firstIssueMessage(error: z.ZodError, fallback = "Data yang dikirim belum sesuai.") {
  return error.issues[0]?.message ?? fallback;
}
