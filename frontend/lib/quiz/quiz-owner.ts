import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { getUserFromRequest, type SessionUser } from "@/lib/auth/auth-service";
import { isStudentRole } from "@/lib/auth/roles";
import { toAnswerMode, type AnswerMode } from "@/lib/quiz/labels";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface Kuis {
  kuis_id: number;
  public_id: string;
  guru_id: number;
  judul: string;
  jenis_soal: string;
  tingkat_kesulitan: string;
  durasi_menit: number;
  kkm: number;
  total_soal: number;
  status: "draft" | "published" | "waiting" | "ongoing" | "selesai";
  kode_kuis: string;
  waktu_mulai_sesi: string | null;
  created_at: string;
  ai_insight?: unknown;
  mode_jawaban: AnswerMode;
  parent_kuis_id: number | null;
}

type OwnerResult =
  | { ok: true; user: SessionUser; kuis: Kuis }
  | { ok: false; response: NextResponse };

export function parseId(raw: string) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function fetchKuis(publicId: string): Promise<Kuis | null> {
  if (!UUID_RE.test(publicId)) return null;
  const { data } = await supabaseServer
    .from("kuis")
    .select(
      "kuis_id, public_id, guru_id, judul, jenis_soal, tingkat_kesulitan, durasi_menit, kkm, total_soal, status, kode_kuis, waktu_mulai_sesi, created_at, ai_insight",
    )
    .eq("public_id", publicId)
    .maybeSingle();
  if (!data) return null;
  return { ...(data as Omit<Kuis, "mode_jawaban" | "parent_kuis_id">), ...(await fetchDashboardV2Fields(data.kuis_id)) };
}

async function fetchDashboardV2Fields(kuisId: number): Promise<Pick<Kuis, "mode_jawaban" | "parent_kuis_id">> {
  const { data, error } = await supabaseServer
    .from("kuis")
    .select("mode_jawaban, parent_kuis_id")
    .eq("kuis_id", kuisId)
    .maybeSingle();
  if (error || !data) return { mode_jawaban: "digital", parent_kuis_id: null };
  return {
    mode_jawaban: toAnswerMode(data.mode_jawaban),
    parent_kuis_id: typeof data.parent_kuis_id === "number" ? data.parent_kuis_id : null,
  };
}

export async function findOwnedQuiz(userId: number, publicId: string): Promise<Kuis | null> {
  const kuis = await fetchKuis(publicId);
  return kuis && kuis.guru_id === userId ? kuis : null;
}

export async function requireQuizOwner(
  request: NextRequest,
  rawQuizId: string,
): Promise<OwnerResult> {
  const [user, kuis] = await Promise.all([
    getUserFromRequest(request),
    fetchKuis(rawQuizId),
  ]);

  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (isStudentRole(user.role) || !kuis || (kuis.guru_id !== user.user_id && user.role !== "admin")) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Kuis tidak ditemukan" }, { status: 404 }),
    };
  }

  return { ok: true, user, kuis };
}
