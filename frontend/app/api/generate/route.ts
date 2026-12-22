import { NextRequest, NextResponse } from "next/server";
import { QUIZ_TITLE_MAX_LENGTH } from "@/lib/quiz/editable";
import { getUserFromRequest } from "@/lib/auth/auth-service";
import { isStudentRole } from "@/lib/auth/roles";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { extractPdfText } from "@/lib/ai/pdf-text";
import { extractPdfImages } from "@/lib/ai/pdf-images";
import { extractPhotosText } from "@/lib/ai/photo-text";
import { SourceTextError } from "@/lib/ai/source-text";
import { VisionError, isVisionConfigured } from "@/lib/ai/google-vision";
import type { AiImage } from "@/lib/ai/provider";
import {
  DIFFICULTIES,
  QUIZ_TYPES,
  GenerateQuestionsError,
  generateQuestions,
  type Difficulty,
  type QuizType,
} from "@/lib/quiz/generate-questions";
import { createQuizWithQuestions } from "@/lib/quiz/create-quiz";
import { findOwnedActiveKelas } from "@/lib/kelas/access.server";
import { getActiveSubscription } from "@/lib/subscription/plans";
import { QuotaLimitError, runWithGenerationQuota } from "@/lib/subscription/quota.server";
import { MAX_MATERIAL_PHOTOS, MAX_MATERIAL_PHOTO_BYTES } from "@/lib/quiz/material-photos";
import { readPdfFile } from "@/lib/ai/pdf-file";

export const maxDuration = 60;

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

function subscriptionLimit(error: string) {
  return NextResponse.json({ error, code: "SUBSCRIPTION_LIMIT" }, { status: 403 });
}

type Material =
  | { kind: "pdf"; buffer: Uint8Array; name: string; size: number }
  | { kind: "photos"; photos: Uint8Array[] };

const isJpeg = (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

async function readMaterial(formData: FormData): Promise<Material | { error: string }> {
  const photos = formData.getAll("photos").filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (photos.length > 0) {
    if (photos.length > MAX_MATERIAL_PHOTOS) return { error: `Maksimal ${MAX_MATERIAL_PHOTOS} foto per kuis` };
    if (photos.some((photo) => photo.size > MAX_MATERIAL_PHOTO_BYTES)) {
      return { error: "Ukuran tiap foto maksimal 2 MB" };
    }
    const buffers = await Promise.all(photos.map(async (photo) => new Uint8Array(await photo.arrayBuffer())));
    if (!buffers.every(isJpeg)) return { error: "Foto harus berformat JPG" };
    return { kind: "photos", photos: buffers };
  }

  const pdf = await readPdfFile(formData.get("file"), "Unggah materi PDF atau foto halaman buku");
  if ("error" in pdf) return pdf;
  return { kind: "pdf", ...pdf };
}

function toInt(value: FormDataEntryValue | null) {
  const n = Number(value);
  return Number.isInteger(n) ? n : NaN;
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (isStudentRole(user.role)) {
      return NextResponse.json({ error: "Akun Anda tidak punya akses ke fitur ini." }, { status: 403 });
    }

    const formData = await request.formData();
    const title = String(formData.get("title") ?? "").trim();
    const type = String(formData.get("type") ?? "") as QuizType;
    const difficulty = String(formData.get("difficulty") ?? "") as Difficulty;
    const durasiMenit = toInt(formData.get("duration"));
    const kkm = toInt(formData.get("kkm"));
    let pilganCount = toInt(formData.get("pilganCount"));
    let isianCount = toInt(formData.get("isianCount"));
    const kelasPublicId = String(formData.get("kelasId") ?? "").trim();

    const material = await readMaterial(formData);
    if ("error" in material) return badRequest(material.error);
    if (!title || title.length > QUIZ_TITLE_MAX_LENGTH) {
      return badRequest("Judul kuis wajib diisi (maksimal 150 karakter)");
    }
    if (!QUIZ_TYPES.includes(type)) return badRequest("Jenis soal tidak valid");
    if (!DIFFICULTIES.includes(difficulty)) {
      return badRequest("Tingkat kesulitan tidak valid");
    }
    if (!(durasiMenit >= 1 && durasiMenit <= 180)) {
      return badRequest("Durasi harus 1 sampai 180 menit");
    }
    if (!(kkm >= 0 && kkm <= 100)) return badRequest("KKM harus 0 sampai 100");

    if (type === "pilihan_ganda") isianCount = 0;
    if (type === "isian_singkat") pilganCount = 0;
    if (!(pilganCount >= 0) || !(isianCount >= 0)) {
      return badRequest("Jumlah soal tidak valid");
    }

    const totalQuestions = pilganCount + isianCount;
    if (totalQuestions < 1) return badRequest("Jumlah soal minimal 1");
    if (type === "campuran" && (pilganCount < 1 || isianCount < 1)) {
      return badRequest("Soal campuran butuh minimal 1 pilihan ganda dan 1 isian singkat");
    }

    const limit = await checkRateLimit(rulesFor("generate", request, user.email));
    if (!limit.allowed) return tooManyRequests(limit.retryAfter);

    const kelas = kelasPublicId ? await findOwnedActiveKelas(user.user_id, kelasPublicId) : null;
    if (kelasPublicId && !kelas) return badRequest("Kelas tidak ditemukan atau sudah diarsipkan. Pilih kelas lain.");

    const subscription = getActiveSubscription({
      subscriptionStatus: user.subscription_status,
      expiredAt: user.expired_at,
      periodStartedAt: user.period_started_at,
    });
    if (!subscription) {
      return subscriptionLimit("Paket belum aktif. Pilih paket Starter atau Pro untuk membuat kuis.");
    }

    const { plan } = subscription;
    if (plan.maxQuestionsPerGenerate === null) {
      return subscriptionLimit("Batas paket Enterprise belum dikonfigurasi. Hubungi tim Smartify.");
    }
    if (totalQuestions > plan.maxQuestionsPerGenerate) {
      return subscriptionLimit(
        `Paket ${plan.name} membatasi maksimal ${plan.maxQuestionsPerGenerate} nomor soal per generate.`,
      );
    }
    if (type === "campuran" && !plan.mixedQuestionTypes) {
      return subscriptionLimit("Soal campuran hanya tersedia untuk paket Pro.");
    }
    if (difficulty === "hard" && !plan.hardDifficulty) {
      return subscriptionLimit("Tingkat kesulitan Sulit hanya tersedia untuk paket Pro.");
    }

    if (material.kind === "photos" && !isVisionConfigured()) {
      return NextResponse.json({ error: "Unggah foto belum tersedia. Gunakan file PDF dulu." }, { status: 503 });
    }

    let sourceText: string;
    let images: AiImage[] = [];
    try {
      if (material.kind === "pdf") {
        images = await extractPdfImages(material.buffer);
        sourceText = await extractPdfText(material.buffer);
      } else {
        sourceText = await extractPhotosText(material.photos);
      }
    } catch (error) {
      if (error instanceof SourceTextError) return badRequest(error.message);
      if (error instanceof VisionError) return NextResponse.json({ error: error.message }, { status: 502 });
      throw error;
    }

    const quizId = await runWithGenerationQuota(user.user_id, totalQuestions, subscription, async () => {
      const { questions, usage } = await generateQuestions({
        sourceText,
        title,
        difficulty,
        pilganCount,
        isianCount,
        images,
      });

      const publicId = await createQuizWithQuestions({
        guruId: user.user_id,
        title,
        type,
        difficulty,
        durasiMenit,
        kkm,
        pilganCount,
        isianCount,
        file: material.kind === "pdf" ? { name: material.name, size: material.size } : undefined,
        questions,
        images,
        kelasId: kelas?.kelas_id,
      });

      return { result: publicId, usage };
    });

    return NextResponse.json({ success: true, quizId });
  } catch (error) {
    if (error instanceof QuotaLimitError) return subscriptionLimit(error.message);
    if (error instanceof GenerateQuestionsError) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    console.error("API generate error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server. Silakan coba lagi." },
      { status: 500 },
    );
  }
}
