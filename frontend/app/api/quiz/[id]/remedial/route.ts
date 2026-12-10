import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireQuizOwner, type Kuis } from "@/lib/quiz/quiz-owner";
import { loadQuestions } from "@/lib/quiz/questions";
import { DIFFICULTIES, GenerateQuestionsError, generateQuestions, type QuizType } from "@/lib/quiz/generate-questions";
import { createQuizWithQuestions } from "@/lib/quiz/create-quiz";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { getActiveSubscription } from "@/lib/subscription/plans";
import { requireFeature } from "@/lib/subscription/require-feature";
import { QuotaLimitError, runWithGenerationQuota } from "@/lib/subscription/quota.server";
import { dedupeNames, normalizeName } from "@/lib/classroom/names";
import { loadQuizResults } from "@/lib/remedial/data.server";
import {
  analyzeStudents,
  buildRemedialMaterial,
  pickResults,
  splitQuestionCounts,
  topicErrorRates,
  weakTopics,
} from "@/lib/remedial/analysis";

export const maxDuration = 60;

const MAX_STUDENTS = 50;

const bodySchema = z.object({
  siswa: z.array(z.string().trim().min(2).max(50)).min(1).max(MAX_STUDENTS),
  jumlahSoal: z.number().int().min(1).max(30),
  difficulty: z.enum(DIFFICULTIES),
});

function notFinished() {
  return NextResponse.json(
    { error: "Remedial hanya bisa dibuat dari kuis yang sudah selesai dan punya nilai siswa." },
    { status: 409 },
  );
}

function remedialQuizType(kuis: Kuis, pilganCount: number, isianCount: number): QuizType {
  if (pilganCount > 0 && isianCount > 0) return "campuran";
  if (isianCount > 0) return "isian_singkat";
  return kuis.jenis_soal === "isian_singkat" ? "isian_singkat" : "pilihan_ganda";
}

export async function GET(request: NextRequest, ctx: RouteContext<"/api/quiz/[id]/remedial">) {
  try {
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;
    const { kuis } = owner;
    if (kuis.status !== "selesai") return notFinished();

    const [soal, results] = await Promise.all([loadQuestions(kuis.kuis_id), loadQuizResults(kuis.kuis_id)]);
    const students = analyzeStudents(soal, results, kuis.kkm);
    const below = pickResults(results, students.filter((s) => s.belowKkm).map((s) => s.nama));
    const subscription = getActiveSubscription({
      subscriptionStatus: owner.user.subscription_status,
      expiredAt: owner.user.expired_at,
      periodStartedAt: owner.user.period_started_at,
    });

    return NextResponse.json({
      judul: kuis.judul,
      kkm: kuis.kkm,
      difficulty: kuis.tingkat_kesulitan,
      totalSoal: soal.length,
      maxSoal: subscription?.plan.maxQuestionsPerGenerate ?? 30,
      hardAllowed: subscription?.plan.hardDifficulty ?? false,
      students,
      topics: topicErrorRates(soal, below),
    });
  } catch (error) {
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
    const { plan } = feature.subscription;

    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Pilih minimal 1 siswa, jumlah soal 1 sampai 30, dan tingkat kesulitan." },
        { status: 400 },
      );
    }
    const { jumlahSoal, difficulty } = parsed.data;
    if (kuis.status !== "selesai") return notFinished();
    if (plan.maxQuestionsPerGenerate !== null && jumlahSoal > plan.maxQuestionsPerGenerate) {
      return NextResponse.json(
        { error: `Paket ${plan.name} membatasi maksimal ${plan.maxQuestionsPerGenerate} soal per kuis.`, code: "SUBSCRIPTION_LIMIT" },
        { status: 403 },
      );
    }
    if (difficulty === "hard" && !plan.hardDifficulty) {
      return NextResponse.json(
        { error: "Tingkat kesulitan Sulit hanya tersedia untuk paket Pro.", code: "SUBSCRIPTION_LIMIT" },
        { status: 403 },
      );
    }

    const [soal, results] = await Promise.all([loadQuestions(kuis.kuis_id), loadQuizResults(kuis.kuis_id)]);
    const siswa = dedupeNames(parsed.data.siswa);
    const known = new Set(results.map((result) => normalizeName(result.nama)));
    if (siswa.some((nama) => !known.has(normalizeName(nama)))) {
      return NextResponse.json(
        { error: "Ada nama yang tidak ikut kuis ini. Pilih siswa dari daftar di halaman ini." },
        { status: 400 },
      );
    }

    const topics = weakTopics(topicErrorRates(soal, pickResults(results, siswa)));
    if (topics.length === 0) {
      return NextResponse.json(
        {
          error:
            "Siswa yang dipilih tidak punya topik dengan kesalahan di atas 30%. Tambahkan siswa lain atau buat kuis baru dari menu Buat kuis.",
        },
        { status: 409 },
      );
    }

    const limit = await checkRateLimit(rulesFor("aiFeature", request, user.email));
    if (!limit.allowed) return tooManyRequests(limit.retryAfter);

    const { pilganCount, isianCount } = splitQuestionCounts(jumlahSoal, soal);
    const quizId = await runWithGenerationQuota(user.user_id, jumlahSoal, feature.subscription, async () => {
      const { questions, usage } = await generateQuestions({
        sourceText: buildRemedialMaterial(
          soal.map((item) => ({
            topik: item.topik,
            teks_soal: item.teks_soal,
            kunci: item.kunci_jawaban?.jawaban_text ?? "",
            penjelasan: item.penjelasan,
          })),
          topics,
        ),
        title: `Remedial ${kuis.judul}`,
        difficulty,
        pilganCount,
        isianCount,
        instruction:
          "Ini kuis remedial. Buat soal BARU yang menguji konsep yang sama dengan soal di materi, dengan kalimat dan angka berbeda. Jangan menyalin soal di materi.",
      });

      const publicId = await createQuizWithQuestions({
        guruId: user.user_id,
        title: `Remedial ${kuis.judul}`.slice(0, 150),
        type: remedialQuizType(kuis, pilganCount, isianCount),
        answerMode: "digital",
        difficulty,
        durasiMenit: kuis.durasi_menit,
        kkm: kuis.kkm,
        pilganCount,
        isianCount,
        questions,
        remedial: { parentKuisId: kuis.kuis_id, roster: siswa },
      });

      return { result: publicId, usage };
    });

    return NextResponse.json({ quizId });
  } catch (error) {
    if (error instanceof QuotaLimitError) {
      return NextResponse.json({ error: error.message, code: "SUBSCRIPTION_LIMIT" }, { status: 403 });
    }
    if (error instanceof GenerateQuestionsError) return NextResponse.json({ error: error.message }, { status: 502 });
    console.error("Create remedial error:", error);
    return NextResponse.json({ error: "Kuis remedial belum berhasil dibuat. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
