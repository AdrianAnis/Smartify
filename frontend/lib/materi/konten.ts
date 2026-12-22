import { z } from "zod";

export const MATERI_JUDUL_MAX = 150;
export const MATERI_MASA_SIMPAN_HARI = 90;
export const MIN_TOPIK = 1;
export const MAX_TOPIK = 8;
export const MAX_GAMBAR = 2;

const teks = (max: number) => z.string().trim().min(1).max(max);

export const topikSchema = z.object({
  judul: teks(MATERI_JUDUL_MAX),
  ringkasan: teks(300),
});

export const daftarTopikSchema = z.object({
  topik: z.array(topikSchema).min(MIN_TOPIK).max(MAX_TOPIK),
});

export type MateriTopik = z.infer<typeof topikSchema>;

export const kontenPenjelasanSchema = z.object({
  ringkasan: teks(1200),
  langkah: z.array(z.object({ judul: teks(120), isi: teks(1500) })).min(2).max(6),
  contoh: z.array(z.object({ isi: teks(800), umum: z.boolean() })).min(1).max(3),
  pertanyaan: z.array(z.object({ pertanyaan: teks(300), jawaban: teks(600) })).min(2).max(4),
});

export const hasilPenjelasanSchema = kontenPenjelasanSchema.extend({
  gambar: z
    .array(z.object({ kata_kunci: teks(80), keterangan: teks(300) }))
    .max(MAX_GAMBAR)
    .default([]),
});

export type KontenPenjelasan = z.infer<typeof kontenPenjelasanSchema>;
export type HasilPenjelasan = z.infer<typeof hasilPenjelasanSchema>;

export const permintaanPenjelasanSchema = z
  .object({ topik: z.number().int().min(0).max(MAX_TOPIK - 1) })
  .strict();

export interface GambarPenjelasan {
  url: string;
  sumberUrl: string;
  judulSumber: string;
  penulis: string;
  lisensi: string;
  keterangan: string;
  lebar: number;
  tinggi: number;
}

export interface Penjelasan {
  topik: string;
  konten: KontenPenjelasan;
  gambar: GambarPenjelasan[];
  dibuatPada: string;
  mirip: boolean;
}

export interface MateriRingkas {
  id: string;
  judul: string;
  topik: MateriTopik[];
  dibuatPada: string;
  kedaluwarsaPada: string;
}

export interface PemakaianKuota {
  terpakai: number;
  batas: number | null;
}

export interface MateriGuruResponse {
  materi: MateriRingkas[];
  kuota: { generate: PemakaianKuota; penjelasan: PemakaianKuota } | null;
}

export interface MateriSiswaResponse {
  materi: MateriRingkas[];
}

export interface MateriDetailSiswa {
  materi: MateriRingkas;
  kelas: { id: string; nama: string };
}

export function issueList(error: z.ZodError) {
  return error.issues.slice(0, 8).map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`);
}
