import "server-only";
import { createHash } from "node:crypto";
import { supabaseServer } from "@/lib/supabase/server";
import { ActionError } from "@/lib/api/action-error";
import { loadQuestions } from "@/lib/quiz/questions";
import type { Kuis } from "@/lib/quiz/quiz-owner";
import type { ActiveSubscription } from "@/lib/subscription/plans";
import { runWithGenerationQuota } from "@/lib/subscription/quota.server";
import { KISI_STARTED_MESSAGE, canCreateKisi } from "./rules";
import { parseKisiIsi } from "./table";
import { INDIKATOR_PER_TOPIK_MAX, generateKisiKisi } from "./generate";

export const KISI_SELECT = "public_id, isi, dibuat_at";

const TABLE_FORMAT = "per_soal";

export interface KisiRow {
  public_id: string;
  isi: unknown;
  dibuat_at: string;
}

export function toKisiResponse(row: KisiRow) {
  return {
    id: row.public_id,
    isi: parseKisiIsi(row.isi),
    dibuatAt: row.dibuat_at,
  };
}

export interface CreateKisiInput {
  userId: number;
  kuis: Kuis;
  subscription: ActiveSubscription;
}

export async function ensureKisiReady(kuis: Kuis) {
  if (!canCreateKisi(kuis.status)) throw new ActionError(KISI_STARTED_MESSAGE, 409);
  const soal = await loadQuestions(kuis.kuis_id);
  if (soal.length === 0) {
    throw new ActionError("Kuis ini belum punya soal, jadi kisi-kisi belum bisa dibuat.", 409);
  }
  return soal;
}

async function findSavedKisi(kuisId: number, sidik: string) {
  const { data, error } = await supabaseServer
    .from("kisi_kisi")
    .select(KISI_SELECT)
    .eq("kuis_id", kuisId)
    .eq("isi->>sidik", sidik)
    .order("dibuat_at", { ascending: false })
    .limit(1);
  if (error) throw error;
  return (data as KisiRow[])[0] ?? null;
}

async function saveKisi(input: CreateKisiInput, isi: unknown) {
  const { data, error } = await supabaseServer
    .from("kisi_kisi")
    .insert({
      kuis_id: input.kuis.kuis_id,
      format: TABLE_FORMAT,
      indikator_per_topik: INDIKATOR_PER_TOPIK_MAX,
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

  const saved = await findSavedKisi(kuis.kuis_id, sidik);
  if (saved) return toKisiResponse(saved);

  return runWithGenerationQuota(input.userId, soal.length, input.subscription, async () => {
    const { isi, usage } = await generateKisiKisi({
      judul: kuis.judul,
      questions,
    });
    return { result: await saveKisi(input, { ...isi, sidik }), usage };
  });
}
