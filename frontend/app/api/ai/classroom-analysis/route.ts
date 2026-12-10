import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth/auth-service";
import { supabaseServer } from "@/lib/supabase/server";
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { requireQuizOwner } from "@/lib/quiz/quiz-owner";
import type { QuestionScore } from "@/lib/classroom/quiz-play";
import type { ClassroomInsight } from "@/lib/quiz/types";
import { getActiveSubscription } from "@/lib/subscription/plans";

const MIN_ERROR_RATE = 30;
const TOTAL_BUDGET_MS = 80_000;
const ATTEMPT_TIMEOUT_MS = 30_000;
const MIN_ATTEMPT_MS = 8_000;
const MAX_ATTEMPTS_PER_MODEL = 2;
const RETRY_DELAY_MS = 1_000;
const FALLBACK_MODELS = [
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.7-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-flash-latest",
  "gemini-3.1-flash-lite",
];

const inFlight = new Map<number, Promise<ClassroomInsight>>();

class InsightRequestError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function modelCandidates() {
  return Array.from(new Set([process.env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean) as string[]));
}
const NO_ISSUE_SUMMARY =
  "Seluruh materi dalam kuis ini sudah dikuasai dengan baik oleh siswa, sehingga tidak ada topik yang perlu mendapat perhatian khusus.";

interface GeminiError {
  status?: number;
  message?: string;
}

function asGeminiError(error: unknown): GeminiError {
  return typeof error === "object" && error !== null ? (error as GeminiError) : {};
}

function sanitizeAnalysis(raw: unknown): ClassroomInsight {
  const insight = (raw ?? {}) as Partial<ClassroomInsight>;
  const allTopics = Array.isArray(insight.topics) ? insight.topics : [];
  const topics = allTopics.filter((t) => Number(t?.error_percentage) > MIN_ERROR_RATE);
  if (topics.length === 0) return { summary: NO_ISSUE_SUMMARY, topics: [] };
  if (topics.length !== allTopics.length) {
    return {
      summary: `Berdasarkan hasil pengerjaan siswa, terdapat ${topics.length} materi yang menunjukkan tingkat kesalahan paling tinggi.`,
      topics,
    };
  }
  return { summary: insight.summary ?? "", topics };
}

async function buildInsight(ai: GoogleGenAI, kuisId: number, judul: string): Promise<ClassroomInsight> {
  const { data: soalList } = await supabaseServer
    .from("soal")
    .select("soal_id, urutan, teks_soal, topik")
    .eq("kuis_id", kuisId);

  const { data: pesertaList } = await supabaseServer
    .from("peserta_kuis")
    .select("peserta_id, nama, status")
    .eq("kuis_id", kuisId)
    .eq("status", "selesai");

  const { data: hasilList } = await supabaseServer
    .from("hasil_kuis")
    .select("peserta_id, score, status_kelulusan, score_per_question")
    .eq("kuis_id", kuisId);

  if (!soalList || !pesertaList || !hasilList || pesertaList.length === 0) {
    throw new InsightRequestError(400, "Tidak cukup data siswa yang selesai mengerjakan untuk dianalisis");
  }

  const soalMap = new Map(soalList.map((s) => [s.soal_id, s]));
  
  const topicStats: Record<string, { attempts: number; correct: number }> = {};
  const questionStats: Record<number, { attempts: number; correct: number }> = {};
  const namaMap = new Map(pesertaList.map((p) => [p.peserta_id, p.nama as string]));
  const studentTopicStats: Record<string, Map<number, { salah: number; total: number }>> = {};

  hasilList.forEach((hasil) => {
    if (Array.isArray(hasil.score_per_question)) {
      hasil.score_per_question.forEach((sq: QuestionScore) => {
        const sId = sq.soal_id;
        const soal = soalMap.get(sId);
        if (!soal) return;

        if (!topicStats[soal.topik]) topicStats[soal.topik] = { attempts: 0, correct: 0 };
        if (!questionStats[sId]) questionStats[sId] = { attempts: 0, correct: 0 };

        topicStats[soal.topik].attempts++;
        questionStats[sId].attempts++;

        if (sq.is_benar) {
          topicStats[soal.topik].correct++;
          questionStats[sId].correct++;
        }

        if (!studentTopicStats[soal.topik]) studentTopicStats[soal.topik] = new Map();
        const studentStat = studentTopicStats[soal.topik].get(hasil.peserta_id) ?? { salah: 0, total: 0 };
        studentStat.total++;
        if (!sq.is_benar) studentStat.salah++;
        studentTopicStats[soal.topik].set(hasil.peserta_id, studentStat);
      });
    }
  });

  const topicAnalysis = Object.entries(topicStats)
    .map(([topik, stat]) => ({
      topik,
      accuracy: Math.round((stat.correct / stat.attempts) * 100),
      errorRate: 100 - Math.round((stat.correct / stat.attempts) * 100),
    }))
    .filter((t) => t.errorRate > MIN_ERROR_RATE)
    .sort((a, b) => b.errorRate - a.errorRate);

  const hardTopics = new Set(topicAnalysis.map((t) => t.topik));

  const questionAnalysis = Object.entries(questionStats)
    .map(([sId, stat]) => {
      const soal = soalMap.get(Number(sId));
      return {
        urutan: soal?.urutan,
        teks_soal: soal?.teks_soal,
        topik: soal?.topik,
        accuracy: Math.round((stat.correct / stat.attempts) * 100),
      };
    })
    .filter((q) => q.topik && hardTopics.has(q.topik) && 100 - q.accuracy > MIN_ERROR_RATE);

  if (topicAnalysis.length === 0) {
    const emptyAnalysis = { summary: NO_ISSUE_SUMMARY, topics: [] };
    await supabaseServer.from("kuis").update({ ai_insight: emptyAnalysis }).eq("kuis_id", kuisId);
    return emptyAnalysis;
  }

  const aiContext = `
Analisis kelas untuk Kuis: ${judul}
Jumlah Siswa Selesai: ${pesertaList.length}

Data Topik:
${topicAnalysis.map(t => `- ${t.topik}: ${t.errorRate}% siswa menjawab salah`).join("\n")}

Data Kesalahan pada Soal:
${questionAnalysis.map(q => `- Soal ${q.urutan} (${q.topik}): ${100 - q.accuracy}% siswa menjawab salah - "${q.teks_soal}"`).join("\n")}

Tugas Anda:
Buatkan "Insight AI" yang mendetail, sangat praktis, dan langsung dapat dieksekusi oleh Guru. 
Untuk bagian "why_difficult" dan "strategy", tulislah penjelasan yang lumayan panjang dan terstruktur (sekitar 2-3 kalimat per poin), bukan hanya beberapa kata singkat. Jelaskan secara spesifik letak kebingungan siswa dari konteks soalnya.
Namun tetap pertahankan gaya bahasa yang ringkas, profesional, dan tidak berbunga-bunga (jangan AI Slop).
Daftar siswa per topik ditambahkan sistem secara terpisah, jadi jangan menyebut nama siswa pada jawaban Anda.
Hanya bahas topik yang tercantum pada "Data Topik" di atas. Jangan menambahkan topik lain, dan jangan membahas materi yang sudah dikuasai siswa.
`;

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      summary: {
        type: Type.STRING,
        description: "Satu kalimat ringkasan (contoh: 'Berdasarkan hasil pengerjaan 32 siswa, terdapat 2 materi yang menunjukkan tingkat kesalahan paling tinggi.')"
      },
      topics: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            materi: { type: Type.STRING, description: "Nama topik/materi" },
            error_percentage: { type: Type.INTEGER, description: "Persentase siswa yang menjawab salah (angka saja)" },
            problematic_questions: { type: Type.STRING, description: "Soal nomor berapa saja yang paling banyak salah (contoh: 'Kesalahan paling banyak terjadi pada soal nomor 3 dan 7.')" },
            why_difficult: { type: Type.STRING, description: "Analisis konkret dan detail (2-3 kalimat) mengapa siswa kesulitan materi ini" },
            strategy: { type: Type.STRING, description: "Strategi praktis dan detail (2-3 kalimat) cara memperbaikinya di kelas" },
          },
          required: ["materi", "error_percentage", "problematic_questions", "why_difficult", "strategy"]
        }
      }
    },
    required: ["summary", "topics"]
  };

  const isRetryable = (e: unknown) => {
    const { status, message } = asGeminiError(e);
    const msg = String(message || "");
    return (
      [429, 500, 502, 503, 504].includes(Number(status)) ||
      /\b(429|500|502|503|504)\b|high demand|UNAVAILABLE|overloaded|RESOURCE_EXHAUSTED/i.test(msg)
    );
  };
  const isQuotaExhausted = (e: unknown) => {
    const { status, message } = asGeminiError(e);
    return Number(status) === 429 && /quota|RESOURCE_EXHAUSTED/i.test(String(message || ""));
  };
  const isTimeout = (e: unknown) => {
    const name = e instanceof Error ? e.name : "";
    return name === "AbortError" || name === "TimeoutError";
  };
  const isModelMissing = (e: unknown) => {
    const { status, message } = asGeminiError(e);
    return Number(status) === 404 || /NOT_FOUND|no longer available|is not found/i.test(String(message || ""));
  };

  const deadline = Date.now() + TOTAL_BUDGET_MS;
  let response: Awaited<ReturnType<typeof ai.models.generateContent>> | undefined;
  let lastError: unknown;

  outer: for (const model of modelCandidates()) {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS_PER_MODEL; attempt++) {
      const remaining = deadline - Date.now();
      if (remaining < MIN_ATTEMPT_MS) break outer;
      try {
        response = await ai.models.generateContent({
          model,
          contents: aiContext,
          config: {
            responseMimeType: "application/json",
            responseSchema: responseSchema,
            abortSignal: AbortSignal.timeout(Math.min(remaining, ATTEMPT_TIMEOUT_MS)),
          },
        });
        break outer;
      } catch (e) {
        lastError = e;
        if (isModelMissing(e)) break;
        if (isQuotaExhausted(e)) {
          console.warn(`Gemini ${model} kuotanya habis, pindah ke model berikutnya`);
          break;
        }
        if (isTimeout(e)) {
          console.warn(`Gemini ${model} tidak merespons dalam batas waktu, pindah ke model berikutnya`);
          break;
        }
        if (!isRetryable(e)) throw e;
        console.warn(`Gemini ${model} gagal (percobaan ${attempt}/${MAX_ATTEMPTS_PER_MODEL}): ${asGeminiError(e).message}`);
        if (attempt < MAX_ATTEMPTS_PER_MODEL) await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
      }
    }
  }

  if (!response) {
    throw lastError || new Error("Semua model Gemini sedang tidak tersedia");
  }

  const aiText = response.text;
  if (!aiText) throw new Error("Gemini returned empty response");

  const parsed = sanitizeAnalysis(JSON.parse(aiText));

  const studentsForTopic = (materi: string) => {
    const key = String(materi ?? "").trim().toLowerCase();
    const topik = Object.keys(studentTopicStats).find((t) => t.trim().toLowerCase() === key);
    if (!topik) return [];
    return Array.from(studentTopicStats[topik].entries())
      .filter(([pesertaId, stat]) => namaMap.has(pesertaId) && stat.salah / stat.total >= 0.5)
      .map(([pesertaId, stat]) => ({ nama: namaMap.get(pesertaId) as string, salah: stat.salah, total: stat.total }))
      .sort((a, b) => b.salah / b.total - a.salah / a.total || a.nama.localeCompare(b.nama));
  };

  const analysis: ClassroomInsight = {
    ...parsed,
    topics: parsed.topics.map((t) => ({ ...t, students: studentsForTopic(t.materi) })),
  };

  await supabaseServer
    .from("kuis")
    .update({ ai_insight: analysis })
    .eq("kuis_id", kuisId);

  return analysis;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const subscription = getActiveSubscription({
      subscriptionStatus: user.subscription_status,
      expiredAt: user.expired_at,
      periodStartedAt: user.period_started_at,
    });
    if (!subscription) {
      return NextResponse.json(
        { error: "AI Insight hanya tersedia untuk pengguna dengan paket aktif.", code: "SUBSCRIPTION_LIMIT" },
        { status: 403 },
      );
    }

    const apiKey = process.env.API_GEMINI_QUIZ;
    if (!apiKey) {
      return NextResponse.json({ error: "API_GEMINI_QUIZ environment variable is missing" }, { status: 500 });
    }

    const ai = new GoogleGenAI({ apiKey });

    const body = await req.json();
    const { kuisId } = body;
    if (!kuisId) return NextResponse.json({ error: "kuisId is required" }, { status: 400 });

    const owner = await requireQuizOwner(req, kuisId.toString());
    if (!owner.ok) return owner.response;
    const { kuis } = owner;

    if (kuis.status !== "selesai") {
      return NextResponse.json({ 
        success: true, 
        pending: true,
        message: "Kuis masih dalam pengerjaan, analisis belum dapat dilakukan." 
      });
    }

    if (kuis.ai_insight) {
      return NextResponse.json({
        success: true,
        analysis: sanitizeAnalysis(kuis.ai_insight),
        cached: true
      });
    }

    let job = inFlight.get(kuis.kuis_id);
    if (!job) {
      job = buildInsight(ai, kuis.kuis_id, kuis.judul).finally(() => inFlight.delete(kuis.kuis_id));
      inFlight.set(kuis.kuis_id, job);
    }

    const analysis = await job;
    return NextResponse.json({ success: true, analysis, cached: false });
  } catch (error) {
    if (error instanceof InsightRequestError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Classroom Analysis error:", error);
    return NextResponse.json(
      { error: "Gagal membuat AI insight. Silakan coba lagi beberapa saat lagi." },
      { status: 500 },
    );
  }
}
