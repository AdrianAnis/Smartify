import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ActionError, actionErrorResponse } from "@/lib/api/action-error";
import { requireQuizOwner } from "@/lib/quiz/quiz-owner";
import { DIFFICULTIES, GenerateQuestionsError } from "@/lib/quiz/generate-questions";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { getActiveSubscription } from "@/lib/subscription/plans";
import { requireFeature } from "@/lib/subscription/require-feature";
import { QuotaLimitError } from "@/lib/subscription/quota.server";
import { topicInfos } from "@/lib/remedial/analysis";
import { createRemedialQuiz, loadRemedialCandidates } from "@/lib/remedial/create.server";

export const maxDuration = 60;

const MAX_STUDENTS = 50;
const MAX_TOPICS = 30;

const bodySchema = z.object({
  siswa: z.array(z.string().trim().min(2).max(50)).min(1).max(MAX_STUDENTS),
  topik: z.array(z.string().trim().min(1).max(200)).min(1).max(MAX_TOPICS),
  jumlahSoal: z.number().int().min(1).max(30),
  durasiMenit: z.number().int().min(1).max(180),
  difficulty: z.enum(DIFFICULTIES),
});

export async function GET(request: NextRequest, ctx: RouteContext<"/api/quiz/[id]/remedial">) {
  try {
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;
    const { kuis } = owner;

    const { soal, students } = await loadRemedialCandidates(kuis);
    const subscription = getActiveSubscription({
      subscriptionStatus: owner.user.subscription_status,
      expiredAt: owner.user.expired_at,
      periodStartedAt: owner.user.period_started_at,
    });

    return NextResponse.json({
      judul: kuis.judul,
      kkm: kuis.kkm,
      difficulty: kuis.tingkat_kesulitan,
      durasiMenit: kuis.durasi_menit,
      totalSoal: soal.length,
      maxSoal: subscription?.plan.maxQuestionsPerGenerate ?? 30,
      hardAllowed: subscription?.plan.hardDifficulty ?? false,
      students,
      topics: topicInfos(soal),
    });
  } catch (error) {
    if (error instanceof ActionError) return actionErrorResponse(error);
    console.error("Load remedial candidates error:", error);
    return NextResponse.json({ error: "Data siswa belum bisa dimuat. Coba lagi sebentar lagi." }, { status: 500 });
  }
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/quiz/[id]/remedial">) {
  try {
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;
    const { kuis, user } = owner;

    const feature = requireFeature(user, "remedial");
    if (!feature.ok) return feature.response;

    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Pilih minimal 1 siswa dan 1 topik, isi jumlah soal 1 sampai 30, durasi 1 sampai 180 menit, dan tingkat kesulitan." },
        { status: 400 },
      );
    }

    const limit = await checkRateLimit(rulesFor("aiFeature", request, user.email));
    if (!limit.allowed) return tooManyRequests(limit.retryAfter);

    const quizId = await createRemedialQuiz({
      userId: user.user_id,
      kuis,
      subscription: feature.subscription,
      siswa: parsed.data.siswa,
      jumlahSoal: parsed.data.jumlahSoal,
      difficulty: parsed.data.difficulty,
      topik: parsed.data.topik,
      durasiMenit: parsed.data.durasiMenit,
    });

    return NextResponse.json({ quizId });
  } catch (error) {
    if (error instanceof ActionError) return actionErrorResponse(error);
    if (error instanceof QuotaLimitError) {
      return NextResponse.json({ error: error.message, code: "SUBSCRIPTION_LIMIT" }, { status: 403 });
    }
    if (error instanceof GenerateQuestionsError) return NextResponse.json({ error: error.message }, { status: 502 });
    console.error("Create remedial error:", error);
    return NextResponse.json({ error: "Kuis remedial belum berhasil dibuat. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
