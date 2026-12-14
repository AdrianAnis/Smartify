import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { getUserFromRequest } from "@/lib/auth/auth-service";
import { getActiveSubscription, planHasFeature } from "@/lib/subscription/plans";
import type { AttentionEntry } from "@/lib/dashboard/attention";
import { PAPER_CHECK_ENABLED } from "@/lib/paper/feature";

const QUIZ_SCAN_LIMIT = 50;

interface QuizRow {
  kuis_id: number;
  public_id: string;
  judul: string;
  status: string;
  mode_jawaban: string | null;
}

function countBy<T>(rows: T[], key: (row: T) => number) {
  const counts = new Map<number, number>();
  for (const row of rows) counts.set(key(row), (counts.get(key(row)) ?? 0) + 1);
  return counts;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Sesi berakhir. Masuk lagi." }, { status: 401 });

    const subscription = getActiveSubscription({
      subscriptionStatus: user.subscription_status,
      expiredAt: user.expired_at,
      periodStartedAt: user.period_started_at,
    });
    const canPaper = PAPER_CHECK_ENABLED && Boolean(subscription && planHasFeature(subscription.plan, "paperCheck"));
    const canRemedial = Boolean(subscription && planHasFeature(subscription.plan, "remedial"));
    if (!canPaper && !canRemedial) return NextResponse.json({ items: [] });

    const { data: quizData, error: quizError } = await supabaseServer
      .from("kuis")
      .select("kuis_id, public_id, judul, status, mode_jawaban")
      .eq("guru_id", user.user_id)
      .in("status", ["published", "selesai"])
      .order("created_at", { ascending: false })
      .limit(QUIZ_SCAN_LIMIT);
    if (quizError) throw quizError;
    const quizzes = (quizData ?? []) as QuizRow[];
    const byId = new Map(quizzes.map((quiz) => [quiz.kuis_id, quiz]));
    const items: AttentionEntry[] = [];

    if (canPaper) {
      const { data: checks, error } = await supabaseServer
        .from("pemeriksaan_kertas")
        .select("pemeriksaan_id, kuis_id, status")
        .eq("guru_id", user.user_id)
        .in("status", ["diproses", "ditinjau", "disimpan"]);
      if (error) throw error;
      const started = new Set((checks ?? []).map((row) => row.kuis_id as number));
      const sheetCounts = new Map<number, number>();
      const open = (checks ?? []).filter((row) => row.status !== "disimpan");
      if (open.length > 0) {
        const { data: sheets, error: sheetError } = await supabaseServer
          .from("lembar_jawaban")
          .select("pemeriksaan_id")
          .in(
            "pemeriksaan_id",
            open.map((row) => row.pemeriksaan_id as number),
          );
        if (sheetError) throw sheetError;
        countBy(sheets ?? [], (row) => row.pemeriksaan_id as number).forEach((count, id) => sheetCounts.set(id, count));
      }
      for (const row of open) {
        const quiz = byId.get(row.kuis_id as number);
        if (!quiz) continue;
        items.push({
          kind: row.status === "ditinjau" ? "kertas_siap" : "kertas_diproses",
          quizId: quiz.public_id,
          judul: quiz.judul,
          count: sheetCounts.get(row.pemeriksaan_id as number) ?? 0,
        });
      }
      for (const quiz of quizzes) {
        if (quiz.mode_jawaban === "kertas" && quiz.status === "published" && !started.has(quiz.kuis_id)) {
          items.push({ kind: "kertas_belum", quizId: quiz.public_id, judul: quiz.judul, count: 0 });
        }
      }
    }

    const finished = quizzes.filter((quiz) => quiz.status === "selesai");
    if (canRemedial && finished.length > 0) {
      const ids = finished.map((quiz) => quiz.kuis_id);
      const [results, children] = await Promise.all([
        supabaseServer.from("hasil_kuis").select("kuis_id").in("kuis_id", ids).eq("status_kelulusan", "remedial"),
        supabaseServer.from("kuis").select("parent_kuis_id").in("parent_kuis_id", ids),
      ]);
      if (results.error) throw results.error;
      if (children.error) throw children.error;
      const handled = new Set((children.data ?? []).map((row) => row.parent_kuis_id as number));
      countBy(results.data ?? [], (row) => row.kuis_id as number).forEach((count, kuisId) => {
        const quiz = byId.get(kuisId);
        if (quiz && !handled.has(kuisId)) items.push({ kind: "remedial", quizId: quiz.public_id, judul: quiz.judul, count });
      });
    }

    return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Dashboard attention error:", error);
    return NextResponse.json({ error: "Info tindak lanjut belum bisa dimuat." }, { status: 500 });
  }
}
