import "server-only";
import { ActionError } from "@/lib/api/action-error";
import { dedupeNames, normalizeName } from "@/lib/classroom/names";
import { createQuizWithQuestions } from "@/lib/quiz/create-quiz";
import { generateQuestions, type Difficulty, type QuizType } from "@/lib/quiz/generate-questions";
import { loadQuestions } from "@/lib/quiz/questions";
import { loadStoredImages } from "@/lib/quiz/question-images.server";
import type { Kuis } from "@/lib/quiz/quiz-owner";
import type { ActiveSubscription } from "@/lib/subscription/plans";
import { runWithGenerationQuota } from "@/lib/subscription/quota.server";
import { loadQuizResults } from "./data.server";
import {
  analyzeStudents,
  buildRemedialMaterial,
  pickResults,
  splitQuestionCounts,
  topicErrorRates,
  weakTopics,
} from "./analysis";

export const REMEDIAL_NOT_FINISHED = "Remedial hanya bisa dibuat dari kuis yang sudah selesai dan punya nilai siswa.";

export function ensureRemedialSource(kuis: Kuis) {
  if (kuis.status !== "selesai") throw new ActionError(REMEDIAL_NOT_FINISHED, 409);
}

export async function loadRemedialCandidates(kuis: Kuis) {
  ensureRemedialSource(kuis);
  const [soal, results] = await Promise.all([loadQuestions(kuis.kuis_id), loadQuizResults(kuis.kuis_id)]);
  return { soal, results, students: analyzeStudents(soal, results, kuis.kkm) };
}

function remedialQuizType(kuis: Kuis, pilganCount: number, isianCount: number): QuizType {
  if (pilganCount > 0 && isianCount > 0) return "campuran";
  if (isianCount > 0) return "isian_singkat";
  return kuis.jenis_soal === "isian_singkat" ? "isian_singkat" : "pilihan_ganda";
}

export function ensureRemedialPlan(subscription: ActiveSubscription, jumlahSoal: number, difficulty: Difficulty) {
  const { plan } = subscription;
  if (plan.maxQuestionsPerGenerate !== null && jumlahSoal > plan.maxQuestionsPerGenerate) {
    throw new ActionError(
      `Paket ${plan.name} membatasi maksimal ${plan.maxQuestionsPerGenerate} soal per kuis.`,
      403,
      "SUBSCRIPTION_LIMIT",
    );
  }
  if (difficulty === "hard" && !plan.hardDifficulty) {
    throw new ActionError("Tingkat kesulitan Sulit hanya tersedia untuk paket Pro.", 403, "SUBSCRIPTION_LIMIT");
  }
}

export interface CreateRemedialInput {
  userId: number;
  kuis: Kuis;
  subscription: ActiveSubscription;
  siswa: string[];
  jumlahSoal: number;
  difficulty: Difficulty;
}

export async function createRemedialQuiz(input: CreateRemedialInput): Promise<string> {
  const { kuis, jumlahSoal, difficulty } = input;
  ensureRemedialPlan(input.subscription, jumlahSoal, difficulty);
  const { soal, results } = await loadRemedialCandidates(kuis);

  const siswa = dedupeNames(input.siswa);
  const known = new Set(results.map((result) => normalizeName(result.nama)));
  if (siswa.length === 0 || siswa.some((nama) => !known.has(normalizeName(nama)))) {
    throw new ActionError("Ada nama yang tidak ikut kuis ini. Pilih siswa dari daftar di halaman ini.", 400);
  }

  const topics = weakTopics(topicErrorRates(soal, pickResults(results, siswa)));
  if (topics.length === 0) {
    throw new ActionError(
      "Siswa yang dipilih tidak punya topik dengan kesalahan di atas 30%. Tambahkan siswa lain atau buat kuis baru dari menu Buat kuis.",
      409,
    );
  }

  const { pilganCount, isianCount } = splitQuestionCounts(jumlahSoal, soal);
  return runWithGenerationQuota(input.userId, jumlahSoal, input.subscription, async () => {
    const images = await loadStoredImages(
      soal.flatMap((item) => (item.gambar_url && topics.includes(item.topik) ? [item.gambar_url] : [])),
    );
    const imageIdByUrl = new Map(images.map((image) => [image.url, image.id]));
    const { questions, usage } = await generateQuestions({
      images,
      sourceText: buildRemedialMaterial(
        soal.map((item) => ({
          gambar: item.gambar_url ? imageIdByUrl.get(item.gambar_url) : undefined,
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
      guruId: input.userId,
      title: `Remedial ${kuis.judul}`.slice(0, 150),
      type: remedialQuizType(kuis, pilganCount, isianCount),
      answerMode: "digital",
      difficulty,
      durasiMenit: kuis.durasi_menit,
      kkm: kuis.kkm,
      pilganCount,
      isianCount,
      questions,
      images,
      remedial: { parentKuisId: kuis.kuis_id, roster: siswa },
    });

    return { result: publicId, usage };
  });
}
