import { z } from "zod";
import type { AiToolDefinition } from "@/lib/ai/provider";
import { KISI_FORMATS } from "@/lib/kisi-kisi/table";
import { DIFFICULTIES } from "@/lib/quiz/generate-questions";
import type { AksiJenis, AsistenTautan } from "./types";

const quizId = z.string().trim().uuid();

export const QUIZ_STATUS_FILTERS = ["draft", "published", "ongoing", "selesai"] as const;

export const HALAMAN = {
  beranda: { label: "Beranda", path: () => "/dashboard" },
  kuis_saya: { label: "Kuis saya", path: () => "/dashboard/kuis" },
  buat_kuis: { label: "Buat kuis", path: () => "/generate" },
  paket: { label: "Paket dan tagihan", path: () => "/dashboard/billing" },
  pengaturan: { label: "Pengaturan", path: () => "/dashboard/pengaturan" },
  detail_kuis: { label: "Detail kuis", path: (id: string) => `/quiz/${id}` },
  hasil_kuis: { label: "Hasil kuis", path: (id: string) => `/quiz/${id}/result` },
  kisi_kisi: { label: "Kisi-kisi", path: (id: string) => `/dashboard/kisi-kisi/${id}` },
  remedial: { label: "Remedial", path: (id: string) => `/dashboard/remedial/${id}` },
  pemeriksaan_kertas: { label: "Pemeriksaan kertas", path: (id: string) => `/dashboard/pemeriksaan-kertas/${id}` },
} as const;

export type HalamanKey = keyof typeof HALAMAN;
const HALAMAN_KEYS = Object.keys(HALAMAN) as [HalamanKey, ...HalamanKey[]];
const QUIZ_PAGES: ReadonlySet<HalamanKey> = new Set([
  "detail_kuis",
  "hasil_kuis",
  "kisi_kisi",
  "remedial",
  "pemeriksaan_kertas",
]);

export function pageNeedsQuiz(halaman: HalamanKey) {
  return QUIZ_PAGES.has(halaman);
}

export function buildTautan(halaman: HalamanKey, kuisId: string | null): AsistenTautan | null {
  const page = HALAMAN[halaman];
  if (pageNeedsQuiz(halaman)) {
    if (!kuisId) return null;
    return { label: page.label, href: page.path(kuisId) };
  }
  return { label: page.label, href: page.path("") };
}

const toolSchemas = {
  cari_kuis: z.object({
    kata_kunci: z.string().trim().max(100).optional(),
    status: z.enum(QUIZ_STATUS_FILTERS).optional(),
  }),
  baca_soal: z.object({ kuis_id: quizId }),
  baca_hasil_ringkas: z.object({ kuis_id: quizId }),
  buka_halaman: z.object({ halaman: z.enum(HALAMAN_KEYS), kuis_id: quizId.optional() }),
  buat_kisi_kisi: z.object({
    kuis_id: quizId,
    format: z.enum(KISI_FORMATS).optional(),
    indikator_per_topik: z.number().int().min(1).max(3).optional(),
  }),
  buat_remedial: z.object({
    kuis_id: quizId,
    jumlah_soal: z.number().int().min(1).max(30).optional(),
    tingkat_kesulitan: z.enum(DIFFICULTIES).optional(),
  }),
};

export type ToolName = keyof typeof toolSchemas;
export type ToolCall = { [K in ToolName]: { name: K; args: z.infer<(typeof toolSchemas)[K]> } }[ToolName];

export const WRITE_TOOLS: Record<ToolName, AksiJenis | null> = {
  cari_kuis: null,
  baca_soal: null,
  baca_hasil_ringkas: null,
  buka_halaman: null,
  buat_kisi_kisi: "buat_kisi_kisi",
  buat_remedial: "buat_remedial",
};

function isToolName(name: string): name is ToolName {
  return Object.hasOwn(toolSchemas, name);
}

export type ParsedToolCall = { ok: true; call: ToolCall } | { ok: false; error: string };

export function parseToolCall(name: string, rawArguments: string): ParsedToolCall {
  if (!isToolName(name)) return { ok: false, error: `Tool ${name.slice(0, 40)} tidak tersedia.` };

  let json: unknown;
  try {
    json = rawArguments.trim() ? JSON.parse(rawArguments) : {};
  } catch {
    return { ok: false, error: "Argumen tool bukan JSON yang valid." };
  }

  const parsed = toolSchemas[name].safeParse(json);
  if (!parsed.success) return { ok: false, error: "Argumen tool tidak valid. Periksa ID kuis dan nilai yang dipakai." };
  return { ok: true, call: { name, args: parsed.data } as ToolCall };
}

const kuisIdProperty = { type: "string", description: "ID kuis dari hasil cari_kuis atau konteks halaman." };

export const TOOL_DEFINITIONS: AiToolDefinition[] = [
  {
    name: "cari_kuis",
    description: "Cari kuis milik guru. Mengembalikan maksimal 10 kuis terbaru beserta ID, judul, status, dan jumlah soal.",
    parameters: {
      type: "object",
      properties: {
        kata_kunci: { type: "string", description: "Potongan judul kuis. Kosongkan untuk semua kuis." },
        status: { type: "string", enum: [...QUIZ_STATUS_FILTERS], description: "Filter status kuis." },
      },
    },
  },
  {
    name: "baca_soal",
    description: "Baca soal, pilihan, topik, dan kunci jawaban dari satu kuis milik guru.",
    parameters: { type: "object", properties: { kuis_id: kuisIdProperty }, required: ["kuis_id"] },
  },
  {
    name: "baca_hasil_ringkas",
    description: "Baca ringkasan nilai satu kuis: rata-rata, siswa di bawah KKM, dan persentase salah per topik.",
    parameters: { type: "object", properties: { kuis_id: kuisIdProperty }, required: ["kuis_id"] },
  },
  {
    name: "buka_halaman",
    description: "Tampilkan tombol untuk membuka halaman Smartify. Halaman tentang satu kuis butuh kuis_id.",
    parameters: {
      type: "object",
      properties: { halaman: { type: "string", enum: HALAMAN_KEYS }, kuis_id: kuisIdProperty },
      required: ["halaman"],
    },
  },
  {
    name: "buat_kisi_kisi",
    description:
      "Usulkan pembuatan kisi-kisi untuk satu kuis. Tidak langsung dijalankan: guru harus menekan Lanjutkan di kartu konfirmasi.",
    parameters: {
      type: "object",
      properties: {
        kuis_id: kuisIdProperty,
        format: { type: "string", enum: [...KISI_FORMATS], description: "per_soal (bawaan) atau per_indikator." },
        indikator_per_topik: { type: "integer", minimum: 1, maximum: 3, description: "Bawaan 1." },
      },
      required: ["kuis_id"],
    },
  },
  {
    name: "buat_remedial",
    description:
      "Usulkan kuis remedial untuk siswa di bawah KKM dari kuis yang sudah selesai. Tidak langsung dijalankan: guru harus menekan Lanjutkan di kartu konfirmasi.",
    parameters: {
      type: "object",
      properties: {
        kuis_id: kuisIdProperty,
        jumlah_soal: { type: "integer", minimum: 1, maximum: 30, description: "Bawaan sama dengan kuis asal." },
        tingkat_kesulitan: { type: "string", enum: [...DIFFICULTIES], description: "Bawaan sama dengan kuis asal." },
      },
      required: ["kuis_id"],
    },
  },
];
