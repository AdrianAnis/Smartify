import { z } from "zod";
import { QUESTION_TYPE_LABELS } from "@/lib/quiz/labels";

export const KISI_FORMATS = ["per_soal", "per_indikator"] as const;
export type KisiFormat = (typeof KISI_FORMATS)[number];

export const KISI_FORMAT_LABELS: Record<KisiFormat, { title: string; description: string }> = {
  per_soal: {
    title: "Per nomor soal",
    description: "Satu baris untuk setiap soal: topik, indikator, level kognitif, dan bentuk soal.",
  },
  per_indikator: {
    title: "Per indikator",
    description: "Satu baris untuk setiap indikator, lengkap dengan nomor soal dan jumlah per level kognitif.",
  },
};

export const COGNITIVE_LEVELS = ["C1", "C2", "C3", "C4", "C5", "C6"] as const;
export type CognitiveLevel = (typeof COGNITIVE_LEVELS)[number];

export const COGNITIVE_LEVEL_LABELS: Record<CognitiveLevel, string> = {
  C1: "Mengingat",
  C2: "Memahami",
  C3: "Menerapkan",
  C4: "Menganalisis",
  C5: "Mengevaluasi",
  C6: "Mencipta",
};

export const kisiIsiSchema = z.object({
  indikator: z
    .array(
      z.object({
        kode: z.string().min(1).max(10),
        topik: z.string().min(1).max(60),
        teks: z.string().min(1).max(300),
      }),
    )
    .min(1),
  soal: z
    .array(
      z.object({
        nomor: z.number().int().positive(),
        indikator: z.string().min(1).max(10),
        level: z.enum(COGNITIVE_LEVELS),
        tipe: z.string().min(1).max(30),
      }),
    )
    .min(1),
});

export type KisiIsi = z.infer<typeof kisiIsiSchema>;

export interface KisiTable {
  headers: string[];
  rows: string[][];
}

export function isKisiFormat(value: unknown): value is KisiFormat {
  return typeof value === "string" && (KISI_FORMATS as readonly string[]).includes(value);
}

export function parseKisiIsi(value: unknown): KisiIsi | null {
  const parsed = kisiIsiSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function levelLabel(level: CognitiveLevel) {
  return `${level} ${COGNITIVE_LEVEL_LABELS[level]}`;
}

export function buildKisiTable(isi: KisiIsi, format: KisiFormat): KisiTable {
  const indikatorByKode = new Map(isi.indikator.map((item) => [item.kode, item]));
  const soal = [...isi.soal].sort((a, b) => a.nomor - b.nomor);

  if (format === "per_soal") {
    return {
      headers: ["No.", "Topik", "Indikator soal", "Level kognitif", "Bentuk soal"],
      rows: soal.map((item) => {
        const indikator = indikatorByKode.get(item.indikator);
        return [
          String(item.nomor),
          indikator?.topik ?? "",
          indikator?.teks ?? "",
          levelLabel(item.level),
          QUESTION_TYPE_LABELS[item.tipe] ?? item.tipe,
        ];
      }),
    };
  }

  return {
    headers: ["Topik", "Indikator", "Nomor soal", ...COGNITIVE_LEVELS, "Jumlah"],
    rows: isi.indikator.map((indikator) => {
      const related = soal.filter((item) => item.indikator === indikator.kode);
      const counts = COGNITIVE_LEVELS.map((level) => related.filter((item) => item.level === level).length);
      return [
        indikator.topik,
        indikator.teks,
        related.map((item) => item.nomor).join(", ") || "-",
        ...counts.map((count) => (count > 0 ? String(count) : "-")),
        String(related.length),
      ];
    }),
  };
}
