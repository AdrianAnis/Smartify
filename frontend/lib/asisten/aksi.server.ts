import "server-only";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { ActionError } from "@/lib/api/action-error";
import { createKisiKisi } from "@/lib/kisi-kisi/create.server";
import { KisiKisiError } from "@/lib/kisi-kisi/generate";
import { KISI_FORMATS } from "@/lib/kisi-kisi/table";
import { DIFFICULTIES, GenerateQuestionsError } from "@/lib/quiz/generate-questions";
import { findOwnedQuiz, type Kuis } from "@/lib/quiz/quiz-owner";
import { createRemedialQuiz } from "@/lib/remedial/create.server";
import { planHasFeature, type ActiveSubscription } from "@/lib/subscription/plans";
import { QuotaLimitError } from "@/lib/subscription/quota.server";
import { AKSI_SELECT, toAksi } from "./chat.server";
import { logAudit } from "./tools.server";
import type { AksiJenis, AksiStatus, AsistenAksi } from "./types";

const AKSI_TTL_MS = 24 * 60 * 60 * 1000;

const kisiParameter = z.object({
  format: z.enum(KISI_FORMATS),
  indikatorPerTopik: z.number().int().min(1).max(3),
});

const remedialParameter = z.object({
  siswa: z.array(z.string().min(2).max(50)).min(1).max(50),
  jumlahSoal: z.number().int().min(1).max(30),
  difficulty: z.enum(DIFFICULTIES),
});

interface AksiRecord {
  aksi_id: number;
  kuis_id: number;
  jenis: AksiJenis;
  parameter: unknown;
  status: AksiStatus;
  dibuat_at: string;
}

async function findAksi(userId: number, publicId: string): Promise<AksiRecord> {
  const { data, error } = await supabaseServer
    .from("aksi_asisten")
    .select("aksi_id, kuis_id, jenis, parameter, status, dibuat_at")
    .eq("public_id", publicId)
    .eq("guru_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ActionError("Tindakan tidak ditemukan.", 404);
  return data as AksiRecord;
}

async function claim(aksiId: number, from: AksiStatus, to: AksiStatus) {
  const { data, error } = await supabaseServer
    .from("aksi_asisten")
    .update({ status: to, ...(to === "dibatalkan" ? { selesai_at: new Date().toISOString() } : {}) })
    .eq("aksi_id", aksiId)
    .eq("status", from)
    .select(AKSI_SELECT)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ActionError("Tindakan ini sudah diproses sebelumnya.", 409);
  return data;
}

async function finish(aksiId: number, patch: { status: AksiStatus; hasil_href?: string; pesan_gagal?: string }) {
  const { data, error } = await supabaseServer
    .from("aksi_asisten")
    .update({ ...patch, selesai_at: new Date().toISOString() })
    .eq("aksi_id", aksiId)
    .select(AKSI_SELECT)
    .single();
  if (error) throw error;
  return toAksi(data);
}

async function ownedQuizById(userId: number, kuisId: number): Promise<Kuis> {
  const { data } = await supabaseServer.from("kuis").select("public_id").eq("kuis_id", kuisId).maybeSingle();
  const kuis = data ? await findOwnedQuiz(userId, data.public_id) : null;
  if (!kuis) throw new ActionError("Kuis untuk tindakan ini sudah tidak ada.", 404);
  return kuis;
}

function featureFor(jenis: AksiJenis) {
  return jenis === "buat_kisi_kisi" ? "kisiKisi" : "remedial";
}

async function run(userId: number, subscription: ActiveSubscription, aksi: AksiRecord): Promise<string> {
  const kuis = await ownedQuizById(userId, aksi.kuis_id);

  if (aksi.jenis === "buat_kisi_kisi") {
    const parameter = kisiParameter.parse(aksi.parameter);
    await createKisiKisi({ userId, kuis, subscription, ...parameter });
    return `/dashboard/kisi-kisi/${kuis.public_id}`;
  }

  const parameter = remedialParameter.parse(aksi.parameter);
  const quizId = await createRemedialQuiz({ userId, kuis, subscription, ...parameter });
  return `/quiz/${quizId}`;
}

function failureMessage(error: unknown) {
  if (error instanceof ActionError || error instanceof QuotaLimitError) return error.message;
  if (error instanceof KisiKisiError || error instanceof GenerateQuestionsError) return error.message;
  return "Tindakan belum berhasil dijalankan. Coba lagi dari halaman fiturnya.";
}

export async function cancelAksi(userId: number, publicId: string): Promise<AsistenAksi> {
  const aksi = await findAksi(userId, publicId);
  const updated = await claim(aksi.aksi_id, "menunggu", "dibatalkan");
  await logAudit(userId, { tool: `batal_${aksi.jenis}`, kuisId: aksi.kuis_id, berhasil: true, ringkasan: "dibatalkan guru" });
  return toAksi(updated);
}

export async function confirmAksi(
  userId: number,
  subscription: ActiveSubscription,
  publicId: string,
): Promise<AsistenAksi> {
  const aksi = await findAksi(userId, publicId);
  if (!planHasFeature(subscription.plan, featureFor(aksi.jenis))) {
    throw new ActionError("Paket yang aktif belum mendukung tindakan ini.", 403, "SUBSCRIPTION_LIMIT");
  }
  if (aksi.status === "menunggu" && Date.now() - new Date(aksi.dibuat_at).getTime() > AKSI_TTL_MS) {
    await claim(aksi.aksi_id, "menunggu", "dibatalkan");
    throw new ActionError("Usulan ini sudah lebih dari 24 jam. Minta asisten membuat usulan baru.", 410);
  }

  await claim(aksi.aksi_id, "menunggu", "diproses");
  try {
    const href = await run(userId, subscription, aksi);
    await logAudit(userId, { tool: aksi.jenis, kuisId: aksi.kuis_id, berhasil: true, ringkasan: "dijalankan setelah konfirmasi" });
    return await finish(aksi.aksi_id, { status: "selesai", hasil_href: href });
  } catch (error) {
    if (!(error instanceof ActionError || error instanceof QuotaLimitError)) console.error("Asisten aksi error:", error);
    const message = failureMessage(error);
    await logAudit(userId, { tool: aksi.jenis, kuisId: aksi.kuis_id, berhasil: false, ringkasan: message });
    return finish(aksi.aksi_id, { status: "gagal", pesan_gagal: message.slice(0, 300) });
  }
}
