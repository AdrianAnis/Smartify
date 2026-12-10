import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import { ActionError } from "@/lib/api/action-error";
import { ensureKisiReady } from "@/lib/kisi-kisi/create.server";
import { DIFFICULTIES, type Difficulty } from "@/lib/quiz/generate-questions";
import { DIFFICULTY_LABELS, QUIZ_STATUS_STYLES, type QuizStatus } from "@/lib/quiz/labels";
import { findOwnedQuiz, type Kuis } from "@/lib/quiz/quiz-owner";
import { loadQuestions } from "@/lib/quiz/questions";
import { pickResults, topicErrorRates, weakTopics } from "@/lib/remedial/analysis";
import { ensureRemedialPlan, loadRemedialCandidates } from "@/lib/remedial/create.server";
import { planHasFeature, type ActiveSubscription } from "@/lib/subscription/plans";
import { buildTautan, pageNeedsQuiz, type ToolCall } from "./tools";
import type { AksiJenis, AsistenTautan } from "./types";

const MAX_QUIZ_RESULTS = 10;
const MAX_SOAL = 40;
const MAX_STUDENTS = 40;
const MAX_TEXT = 500;
const LETTERS = "ABCDEFGH";

export interface ToolContext {
  userId: number;
  subscription: ActiveSubscription;
}

export interface ToolOutcome {
  output: unknown;
  tautan?: AsistenTautan;
  aksiId?: number;
}

interface AuditEntry {
  tool: string;
  kuisId: number | null;
  berhasil: boolean;
  ringkasan: string;
}

export async function logAudit(userId: number, entry: AuditEntry) {
  const { error } = await supabaseServer.from("log_audit_asisten").insert({
    guru_id: userId,
    tool: entry.tool,
    kuis_id: entry.kuisId,
    berhasil: entry.berhasil,
    ringkasan: entry.ringkasan.slice(0, 200),
  });
  if (error) console.error("Asisten audit log error:", error);
}

function clip(text: string, max = MAX_TEXT) {
  return text.length > max ? `${text.slice(0, max)}...` : text;
}

function statusLabel(status: string) {
  return QUIZ_STATUS_STYLES[status as QuizStatus]?.label ?? status;
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

class ToolFailure extends Error {
  constructor(
    message: string,
    readonly kuisId: number | null = null,
    readonly tautan?: AsistenTautan,
  ) {
    super(message);
  }
}

async function ownedQuiz(ctx: ToolContext, publicId: string): Promise<Kuis> {
  const kuis = await findOwnedQuiz(ctx.userId, publicId);
  if (!kuis) throw new ToolFailure("Kuis tidak ditemukan di akun guru ini.");
  return kuis;
}

async function cariKuis(ctx: ToolContext, args: Extract<ToolCall, { name: "cari_kuis" }>["args"]) {
  let query = supabaseServer
    .from("kuis")
    .select("public_id, judul, status, total_soal, created_at")
    .eq("guru_id", ctx.userId)
    .order("created_at", { ascending: false })
    .limit(MAX_QUIZ_RESULTS);
  if (args.kata_kunci) query = query.ilike("judul", `%${escapeLike(args.kata_kunci)}%`);
  if (args.status === "ongoing") query = query.in("status", ["waiting", "ongoing"]);
  else if (args.status) query = query.eq("status", args.status);

  const { data, error } = await query;
  if (error) throw error;

  const kuis = (data ?? []).map((row) => ({
    id: row.public_id,
    judul: row.judul,
    status: statusLabel(row.status),
    jumlah_soal: row.total_soal,
    dibuat: String(row.created_at).slice(0, 10),
  }));
  return { outcome: { output: { kuis } }, audit: { kuisId: null, ringkasan: `${kuis.length} kuis ditemukan` } };
}

async function bacaSoal(ctx: ToolContext, kuisPublicId: string) {
  const kuis = await ownedQuiz(ctx, kuisPublicId);
  const soal = await loadQuestions(kuis.kuis_id);
  const output = {
    judul: kuis.judul,
    jumlah_soal: soal.length,
    soal: soal.slice(0, MAX_SOAL).map((item) => ({
      nomor: item.urutan,
      tipe: item.tipe_soal,
      topik: item.topik,
      teks: clip(item.teks_soal),
      pilihan: item.pilihan.map((pilihan, index) => `${LETTERS[index] ?? index + 1}. ${clip(pilihan.teks_pilihan, 150)}`),
      kunci:
        item.tipe_soal === "pilihan_ganda"
          ? LETTERS[item.pilihan.findIndex((pilihan) => pilihan.is_benar)] ?? ""
          : clip(item.kunci_jawaban?.jawaban_text ?? "", 200),
    })),
  };
  return { outcome: { output }, audit: { kuisId: kuis.kuis_id, ringkasan: `${soal.length} soal dibaca` } };
}

async function bacaHasilRingkas(ctx: ToolContext, kuisPublicId: string) {
  const kuis = await ownedQuiz(ctx, kuisPublicId);
  if (kuis.status !== "selesai") {
    return {
      outcome: { output: { judul: kuis.judul, status: statusLabel(kuis.status), keterangan: "Kuis belum selesai, nilai belum final." } },
      audit: { kuisId: kuis.kuis_id, ringkasan: "kuis belum selesai" },
    };
  }

  const { soal, results, students } = await loadRemedialCandidates(kuis);
  const scores = results.map((result) => result.score);
  const below = students.filter((student) => student.belowKkm);
  const output = {
    judul: kuis.judul,
    kkm: kuis.kkm,
    jumlah_siswa_dinilai: results.length,
    rata_rata: scores.length ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)) : 0,
    tertinggi: scores.length ? Math.max(...scores) : 0,
    terendah: scores.length ? Math.min(...scores) : 0,
    jumlah_di_bawah_kkm: below.length,
    di_bawah_kkm: below.slice(0, MAX_STUDENTS).map((student) => ({
      nama: student.nama,
      nilai: student.score,
      topik_salah: student.topikSalah,
    })),
    persen_salah_per_topik: topicErrorRates(soal, results).map((topic) => ({
      topik: topic.topik,
      persen_salah: Math.round(topic.errorRate * 100),
    })),
  };
  return { outcome: { output }, audit: { kuisId: kuis.kuis_id, ringkasan: `hasil ${results.length} siswa dibaca` } };
}

async function bukaHalaman(ctx: ToolContext, args: Extract<ToolCall, { name: "buka_halaman" }>["args"]) {
  let kuis: Kuis | null = null;
  if (pageNeedsQuiz(args.halaman)) {
    if (!args.kuis_id) throw new ToolFailure("Halaman ini butuh kuis_id. Cari kuisnya dulu dengan cari_kuis.");
    kuis = await ownedQuiz(ctx, args.kuis_id);
  }
  const tautan = buildTautan(args.halaman, kuis?.public_id ?? null);
  if (!tautan) throw new ToolFailure("Halaman tidak bisa dibuka.");
  return {
    outcome: { output: { tombol: `Tombol "${tautan.label}" sudah ditampilkan ke guru.` }, tautan },
    audit: { kuisId: kuis?.kuis_id ?? null, ringkasan: args.halaman },
  };
}

async function insertAksi(ctx: ToolContext, kuis: Kuis, jenis: AksiJenis, parameter: object, ringkasan: string) {
  const { data, error } = await supabaseServer
    .from("aksi_asisten")
    .insert({ guru_id: ctx.userId, kuis_id: kuis.kuis_id, jenis, parameter, ringkasan: ringkasan.slice(0, 300) })
    .select("aksi_id")
    .single();
  if (error) throw error;
  return data.aksi_id as number;
}

const WAITING_OUTPUT = {
  status: "menunggu_konfirmasi",
  keterangan: "Kartu konfirmasi sudah tampil. Minta guru menekan Lanjutkan untuk menjalankan, atau Batal.",
};

async function usulkanKisi(ctx: ToolContext, args: Extract<ToolCall, { name: "buat_kisi_kisi" }>["args"]) {
  if (!planHasFeature(ctx.subscription.plan, "kisiKisi")) throw new ToolFailure("Paket guru belum mendukung kisi-kisi.");
  const kuis = await ownedQuiz(ctx, args.kuis_id);
  try {
    await ensureKisiReady(kuis);
  } catch (error) {
    if (error instanceof ActionError) throw new ToolFailure(error.message, kuis.kuis_id);
    throw error;
  }

  const format = args.format ?? "per_soal";
  const indikatorPerTopik = args.indikator_per_topik ?? 1;
  const ringkasan = `Buat kisi-kisi "${clip(kuis.judul, 120)}" ${
    format === "per_soal" ? "per nomor soal" : "per indikator"
  }, ${indikatorPerTopik} indikator per topik. Memakai 1 kuota generate.`;
  const aksiId = await insertAksi(ctx, kuis, "buat_kisi_kisi", { format, indikatorPerTopik }, ringkasan);
  return { outcome: { output: WAITING_OUTPUT, aksiId }, audit: { kuisId: kuis.kuis_id, ringkasan: "usulan kisi-kisi" } };
}

function defaultDifficulty(kuis: Kuis, hardAllowed: boolean): Difficulty {
  const current = (DIFFICULTIES as readonly string[]).includes(kuis.tingkat_kesulitan)
    ? (kuis.tingkat_kesulitan as Difficulty)
    : "medium";
  return current === "hard" && !hardAllowed ? "medium" : current;
}

async function usulkanRemedial(ctx: ToolContext, args: Extract<ToolCall, { name: "buat_remedial" }>["args"]) {
  const { plan } = ctx.subscription;
  if (!planHasFeature(plan, "remedial")) throw new ToolFailure("Paket guru belum mendukung remedial.");
  const kuis = await ownedQuiz(ctx, args.kuis_id);
  const remedialPage = buildTautan("remedial", kuis.public_id) ?? undefined;

  try {
    const { soal, results, students } = await loadRemedialCandidates(kuis);
    const siswa = students.filter((student) => student.belowKkm).map((student) => student.nama);
    if (siswa.length === 0) {
      throw new ToolFailure(
        "Tidak ada siswa di bawah KKM. Guru bisa memilih siswa sendiri di halaman Remedial.",
        kuis.kuis_id,
        remedialPage,
      );
    }
    if (weakTopics(topicErrorRates(soal, pickResults(results, siswa))).length === 0) {
      throw new ToolFailure(
        "Siswa di bawah KKM tidak punya topik dengan kesalahan di atas 30%. Guru bisa memilih siswa sendiri di halaman Remedial.",
        kuis.kuis_id,
        remedialPage,
      );
    }

    const maxSoal = Math.min(plan.maxQuestionsPerGenerate ?? 30, 30);
    const jumlahSoal = args.jumlah_soal ?? Math.max(1, Math.min(soal.length, maxSoal));
    const difficulty = args.tingkat_kesulitan ?? defaultDifficulty(kuis, plan.hardDifficulty);
    ensureRemedialPlan(ctx.subscription, jumlahSoal, difficulty);

    const ringkasan = `Buat kuis remedial dari "${clip(kuis.judul, 100)}" untuk ${siswa.length} siswa di bawah KKM: ${jumlahSoal} soal, tingkat ${
      DIFFICULTY_LABELS[difficulty]
    }. Memakai 1 kuota generate.`;
    const aksiId = await insertAksi(ctx, kuis, "buat_remedial", { siswa, jumlahSoal, difficulty }, ringkasan);
    return {
      outcome: { output: { ...WAITING_OUTPUT, jumlah_siswa: siswa.length }, aksiId },
      audit: { kuisId: kuis.kuis_id, ringkasan: "usulan remedial" },
    };
  } catch (error) {
    if (error instanceof ActionError) throw new ToolFailure(error.message, kuis.kuis_id, remedialPage);
    throw error;
  }
}

function dispatch(ctx: ToolContext, call: ToolCall) {
  switch (call.name) {
    case "cari_kuis":
      return cariKuis(ctx, call.args);
    case "baca_soal":
      return bacaSoal(ctx, call.args.kuis_id);
    case "baca_hasil_ringkas":
      return bacaHasilRingkas(ctx, call.args.kuis_id);
    case "buka_halaman":
      return bukaHalaman(ctx, call.args);
    case "buat_kisi_kisi":
      return usulkanKisi(ctx, call.args);
    case "buat_remedial":
      return usulkanRemedial(ctx, call.args);
  }
}

export async function executeTool(ctx: ToolContext, call: ToolCall): Promise<ToolOutcome> {
  try {
    const { outcome, audit } = await dispatch(ctx, call);
    await logAudit(ctx.userId, { tool: call.name, berhasil: true, ...audit });
    return outcome;
  } catch (error) {
    if (error instanceof ToolFailure) {
      await logAudit(ctx.userId, { tool: call.name, kuisId: error.kuisId, berhasil: false, ringkasan: error.message });
      return { output: { error: error.message }, tautan: error.tautan };
    }
    console.error(`Asisten tool ${call.name} error:`, error);
    await logAudit(ctx.userId, { tool: call.name, kuisId: null, berhasil: false, ringkasan: "kesalahan server" });
    return { output: { error: "Data belum bisa dibaca karena kesalahan server." } };
  }
}
