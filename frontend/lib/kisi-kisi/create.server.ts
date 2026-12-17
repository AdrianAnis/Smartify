import "server-only";
import { createHash } from "node:crypto";
import { supabaseServer } from "@/lib/supabase/server";
import { ActionError } from "@/lib/api/action-error";
import { loadQuestions } from "@/lib/quiz/questions";
import type { Kuis } from "@/lib/quiz/quiz-owner";
import type { ActiveSubscription } from "@/lib/subscription/plans";
import { runWithGenerationQuota } from "@/lib/subscription/quota.server";
import { KISI_STARTED_MESSAGE, canCreateKisi } from "./rules";
import { parseKisiIsi, type KisiFormat } from "./table";
import { generateKisiKisi } from "./generate";

export const KISI_SELECT = "public_id, format, indikator_per_topik, isi, dibuat_at";

export interface KisiRow {
  public_id: string;
  format: string;
  indikator_per_topik: number;
  isi: unknown;
  dibuat_at: string;
}

export function toKisiResponse(row: KisiRow) {
  return {
    id: row.public_id,
    format: row.format,
    indikatorPerTopik: row.indikator_per_topik,
    isi: parseKisiIsi(row.isi),
    dibuatAt: row.dibuat_at,
  };
}

export interface CreateKisiInput {
  userId: number;
  kuis: Kuis;
  subscription: ActiveSubscription;
  format: KisiFormat;
  indikatorPerTopik: number;
}

export async function ensureKisiReady(kuis: Kuis) {
  if (!canCreateKisi(kuis.status)) throw new ActionError(KISI_STARTED_MESSAGE, 409);
  const soal = await loadQuestions(kuis.kuis_id);
  if (soal.length === 0) {
    throw new ActionError("Kuis ini belum punya soal, jadi kisi-kisi belum bisa dibuat.", 409);
  }
  return soal;
}

async function findReusableIsi(kuisId: number, indikatorPerTopik: number, sidik: string) {
  const { data, error } = await supabaseServer
    .from("kisi_kisi")
    .select(KISI_SELECT)
    .eq("kuis_id", kuisId)
    .eq("indikator_per_topik", indikatorPerTopik)
    .eq("isi->>sidik", sidik)
    .order("dibuat_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return data as KisiRow[];
}

async function saveKisi(input: CreateKisiInput, isi: unknown) {
  const { data, error } = await supabaseServer
    .from("kisi_kisi")
    .insert({
      kuis_id: input.kuis.kuis_id,
      format: input.format,
      indikator_per_topik: input.indikatorPerTopik,
      isi,
    })
    .select(KISI_SELECT)
    .single();
  if (error) throw error;
  return toKisiResponse(data as KisiRow);
}

export async function createKisiKisi(input: CreateKisiInput) {
  const { kuis } = input;
  const soal = await ensureKisiReady(kuis);

  const questions = soal.map((item) => ({
    nomor: item.urutan,
    teks: item.teks_soal,
    tipe: item.tipe_soal,
    topik: item.topik,
    kunci: item.kunci_jawaban?.jawaban_text ?? "",
  }));
  const sidik = createHash("sha256").update(JSON.stringify([kuis.judul, questions])).digest("hex");

  const saved = await findReusableIsi(kuis.kuis_id, input.indikatorPerTopik, sidik);
  if (saved.length > 0) {
    const sameFormat = saved.find((row) => row.format === input.format);
    return sameFormat ? toKisiResponse(sameFormat) : saveKisi(input, saved[0].isi);
  }

  return runWithGenerationQuota(input.userId, soal.length, input.subscription, async () => {
    const { isi, usage } = await generateKisiKisi({
      judul: kuis.judul,
      indikatorPerTopik: input.indikatorPerTopik,
      questions,
    });
    return { result: await saveKisi(input, { ...isi, sidik }), usage };
  });
}
