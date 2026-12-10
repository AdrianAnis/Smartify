import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import { normalizeName } from "@/lib/classroom/names";
import type { RemedialSourceResult } from "./analysis";

interface ScoreRow {
  soal_id: number;
  is_benar: boolean;
}

export async function loadQuizResults(kuisId: number): Promise<RemedialSourceResult[]> {
  const [{ data: peserta, error: pesertaError }, { data: hasil, error: hasilError }] = await Promise.all([
    supabaseServer.from("peserta_kuis").select("peserta_id, nama").eq("kuis_id", kuisId),
    supabaseServer.from("hasil_kuis").select("peserta_id, score, score_per_question").eq("kuis_id", kuisId),
  ]);
  if (pesertaError) throw pesertaError;
  if (hasilError) throw hasilError;

  const namaById = new Map((peserta ?? []).map((row) => [row.peserta_id as number, row.nama as string]));
  return (hasil ?? []).flatMap((row) => {
    const nama = namaById.get(row.peserta_id);
    if (!nama) return [];
    const perSoal = Array.isArray(row.score_per_question)
      ? (row.score_per_question as ScoreRow[]).filter(
          (item) => typeof item?.soal_id === "number" && typeof item?.is_benar === "boolean",
        )
      : [];
    return [{ nama, score: Number(row.score), perSoal }];
  });
}

export async function listRoster(kuisId: number): Promise<string[]> {
  const { data, error } = await supabaseServer
    .from("remedial_peserta")
    .select("nama")
    .eq("kuis_id", kuisId)
    .order("nama", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => row.nama as string);
}

export async function addToRoster(kuisId: number, names: string[]) {
  if (names.length === 0) return;
  const { error } = await supabaseServer
    .from("remedial_peserta")
    .upsert(
      names.map((nama) => ({ kuis_id: kuisId, nama, nama_normal: normalizeName(nama) })),
      { onConflict: "kuis_id,nama_normal", ignoreDuplicates: true },
    );
  if (error) throw error;
}

export async function isOnRoster(kuisId: number, nama: string) {
  const { data, error } = await supabaseServer
    .from("remedial_peserta")
    .select("remedial_peserta_id")
    .eq("kuis_id", kuisId)
    .eq("nama_normal", normalizeName(nama))
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}
