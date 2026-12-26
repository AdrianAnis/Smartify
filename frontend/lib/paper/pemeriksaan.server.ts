import "server-only";
import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { getUserFromRequest, type SessionUser } from "@/lib/auth/auth-service";
import { loadQuestions } from "@/lib/quiz/questions";
import type { QuizSoal } from "@/lib/quiz/types";
import { VisionError, readImageText } from "@/lib/ai/google-vision";
import { normalizeName } from "@/lib/classroom/names";
import { PAPER_BUCKET, PHOTO_RETENTION_DAYS, type NomorStatus, type PaperCheckStatus, type SheetStatus } from "./constants";
import { PAPER_CHECK_ENABLED } from "./feature";
import { describeKey, gradeAnswer, scoreSheet, suggestStudent, type PaperQuestion } from "./grading";
import { ReadSheetError, readSheetAnswers } from "./read-sheet";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PEMERIKSAAN_COLUMNS =
  "pemeriksaan_id, public_id, kuis_id, guru_id, status, soal_dipilih, daftar_siswa, kuis(public_id, judul, kkm)";

export interface Pemeriksaan {
  pemeriksaan_id: number;
  public_id: string;
  kuis_id: number;
  guru_id: number;
  status: PaperCheckStatus;
  soal_dipilih: number[];
  daftar_siswa: string[];
  kuis: { public_id: string; judul: string; kkm: number };
}

interface LembarRow {
  lembar_id: number;
  public_id: string;
  siswa_nama: string | null;
  nama_terbaca: string | null;
  storage_paths: string[];
  status: SheetStatus;
  pesan_gagal: string | null;
  dihapus_at: string | null;
  lembar_nomor: {
    soal_id: number;
    nomor: number;
    jawaban_terbaca: string;
    keyakinan: number;
    status: NomorStatus;
    keterangan: string;
    diubah_guru: boolean;
  }[];
}

type OwnerResult =
  | { ok: true; user: SessionUser; pemeriksaan: Pemeriksaan }
  | { ok: false; response: NextResponse };

export class PaperCheckError extends Error {
  constructor(
    message: string,
    readonly status = 409,
  ) {
    super(message);
  }
}

function toPemeriksaan(row: unknown): Pemeriksaan {
  const record = row as Pemeriksaan & { kuis: Pemeriksaan["kuis"] | Pemeriksaan["kuis"][] };
  return { ...record, kuis: Array.isArray(record.kuis) ? record.kuis[0] : record.kuis };
}

export async function findPemeriksaan(publicId: string): Promise<Pemeriksaan | null> {
  if (!UUID_RE.test(publicId)) return null;
  const { data } = await supabaseServer
    .from("pemeriksaan_kertas")
    .select(PEMERIKSAAN_COLUMNS)
    .eq("public_id", publicId)
    .maybeSingle();
  return data ? toPemeriksaan(data) : null;
}

export async function findOpenPemeriksaan(kuisId: number): Promise<Pemeriksaan | null> {
  const { data } = await supabaseServer
    .from("pemeriksaan_kertas")
    .select(PEMERIKSAAN_COLUMNS)
    .eq("kuis_id", kuisId)
    .neq("status", "disimpan")
    .order("dibuat_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? toPemeriksaan(data) : null;
}

export function rejectIfPaperCheckDisabled() {
  if (PAPER_CHECK_ENABLED) return null;
  return NextResponse.json({ error: "Pemeriksaan kertas belum tersedia." }, { status: 404 });
}

export async function requirePemeriksaanOwner(request: NextRequest, publicId: string): Promise<OwnerResult> {
  const disabled = rejectIfPaperCheckDisabled();
  if (disabled) return { ok: false, response: disabled };
  const [user, pemeriksaan] = await Promise.all([getUserFromRequest(request), findPemeriksaan(publicId)]);
  if (!user) return { ok: false, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (!pemeriksaan || pemeriksaan.guru_id !== user.user_id) {
    return { ok: false, response: NextResponse.json({ error: "Pemeriksaan tidak ditemukan" }, { status: 404 }) };
  }
  return { ok: true, user, pemeriksaan };
}

export function toPaperQuestion(soal: QuizSoal): PaperQuestion {
  return {
    soal_id: soal.soal_id,
    nomor: soal.urutan,
    tipe: soal.tipe_soal,
    poin: soal.poin || 10,
    pilihan: soal.pilihan.map((option) => ({ teks: option.teks_pilihan, is_benar: option.is_benar })),
    kunci: soal.kunci_jawaban?.jawaban_text ?? "",
    alternatif: soal.kunci_jawaban?.kata_kunci ?? [],
  };
}

async function loadSelectedQuestions(pemeriksaan: Pemeriksaan) {
  const selected = new Set(pemeriksaan.soal_dipilih);
  return (await loadQuestions(pemeriksaan.kuis_id)).filter((soal) => selected.has(soal.soal_id));
}

async function loadSheets(pemeriksaanId: number): Promise<LembarRow[]> {
  const { data, error } = await supabaseServer
    .from("lembar_jawaban")
    .select(
      "lembar_id, public_id, siswa_nama, nama_terbaca, storage_paths, status, pesan_gagal, dihapus_at, lembar_nomor(soal_id, nomor, jawaban_terbaca, keyakinan, status, keterangan, diubah_guru)",
    )
    .eq("pemeriksaan_id", pemeriksaanId)
    .order("dibuat_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as LembarRow[];
}

export async function countSheetsUsed(userId: number, periodStartedAt: Date) {
  const { data, error } = await supabaseServer
    .from("pemeriksaan_kertas")
    .select("lembar_jawaban(lembar_id, diproses_at)")
    .eq("guru_id", userId);
  if (error) throw error;
  const start = periodStartedAt.getTime();
  return (data ?? []).reduce((sum, row) => {
    const sheets = (row.lembar_jawaban ?? []) as { diproses_at: string | null }[];
    return sum + sheets.filter((sheet) => sheet.diproses_at && new Date(sheet.diproses_at).getTime() >= start).length;
  }, 0);
}

export async function buildPemeriksaanDetail(pemeriksaan: Pemeriksaan) {
  const [soal, sheets] = await Promise.all([loadQuestions(pemeriksaan.kuis_id), loadSheets(pemeriksaan.pemeriksaan_id)]);
  const selected = new Set(pemeriksaan.soal_dipilih);
  const poinBySoal = new Map(soal.map((item) => [item.soal_id, item.poin || 10]));
  const publicBySoal = new Map(soal.map((item) => [item.soal_id, item.public_id]));

  return {
    pemeriksaan: {
      id: pemeriksaan.public_id,
      status: pemeriksaan.status,
      daftarSiswa: pemeriksaan.daftar_siswa,
      soalDipilih: soal.filter((item) => selected.has(item.soal_id)).map((item) => item.public_id),
    },
    kuis: { id: pemeriksaan.kuis.public_id, judul: pemeriksaan.kuis.judul, kkm: pemeriksaan.kuis.kkm },
    soal: soal.map((item) => {
      const question = toPaperQuestion(item);
      return { id: item.public_id, nomor: item.urutan, teks: item.teks_soal, tipe: item.tipe_soal, kunci: describeKey(question) };
    }),
    lembar: sheets.map((sheet) => {
      const nomor = [...sheet.lembar_nomor].sort((a, b) => a.nomor - b.nomor);
      return {
        id: sheet.public_id,
        siswa: sheet.siswa_nama,
        namaTerbaca: sheet.nama_terbaca,
        saranSiswa: sheet.siswa_nama ? null : suggestStudent(sheet.nama_terbaca, pemeriksaan.daftar_siswa),
        status: sheet.status,
        pesanGagal: sheet.pesan_gagal,
        jumlahFoto: sheet.dihapus_at ? 0 : sheet.storage_paths.length,
        nilai: sheet.status === "selesai"
          ? scoreSheet(nomor.map((item) => ({ status: item.status, poin: poinBySoal.get(item.soal_id) ?? 10 })))
          : null,
        nomor: nomor.map((item) => ({
          soalId: publicBySoal.get(item.soal_id) ?? "",
          nomor: item.nomor,
          jawaban: item.jawaban_terbaca,
          keyakinan: Number(item.keyakinan),
          status: item.status,
          keterangan: item.keterangan,
          diubahGuru: item.diubah_guru,
        })),
      };
    }),
  };
}

async function downloadPhoto(path: string) {
  const { data, error } = await supabaseServer.storage.from(PAPER_BUCKET).download(path);
  if (error || !data) throw new PaperCheckError("Foto lembar tidak ditemukan. Hapus lembar ini lalu unggah ulang.");
  return new Uint8Array(await data.arrayBuffer());
}

async function processSheet(sheet: LembarRow, questions: PaperQuestion[]) {
  const readings = [];
  for (const path of sheet.storage_paths) readings.push(await readImageText(await downloadPhoto(path)));

  const text = readings.map((reading) => reading.text).filter(Boolean).join("\n\n");
  if (!text) throw new PaperCheckError("Foto belum terbaca. Coba ambil ulang dengan cahaya yang cukup.");

  const confidence = Math.min(...readings.map((reading) => reading.confidence));
  const reading = await readSheetAnswers(text, confidence, questions);

  const rows = questions.map((question) => {
    const read = reading.answers.get(question.nomor) ?? { jawaban: "", keyakinan: 0, penilaianAi: "tidak_yakin" as const };
    const graded = gradeAnswer(question, read);
    return {
      lembar_id: sheet.lembar_id,
      soal_id: question.soal_id,
      nomor: question.nomor,
      jawaban_terbaca: (question.tipe === "pilihan_ganda" ? read.jawaban : graded.jawabanTeks).slice(0, 500),
      keyakinan: Math.round(Math.max(0, Math.min(1, read.keyakinan)) * 100) / 100,
      status: graded.status,
      keterangan: graded.keterangan.slice(0, 200),
      diubah_guru: false,
    };
  });

  const { error: deleteError } = await supabaseServer.from("lembar_nomor").delete().eq("lembar_id", sheet.lembar_id);
  if (deleteError) throw deleteError;
  const { error: insertError } = await supabaseServer.from("lembar_nomor").insert(rows);
  if (insertError) throw insertError;

  const { error } = await supabaseServer
    .from("lembar_jawaban")
    .update({ status: "selesai", pesan_gagal: null, nama_terbaca: reading.namaSiswa?.slice(0, 100) ?? null })
    .eq("lembar_id", sheet.lembar_id);
  if (error) throw error;
}

function sheetFailureMessage(error: unknown) {
  if (error instanceof PaperCheckError || error instanceof VisionError || error instanceof ReadSheetError) {
    return error.message;
  }
  console.error("Process sheet error:", error);
  return "Lembar ini belum berhasil diperiksa. Coba proses lagi.";
}

export async function processPemeriksaan(pemeriksaan: Pemeriksaan) {
  const questions = (await loadSelectedQuestions(pemeriksaan)).map(toPaperQuestion);
  const sheets = (await loadSheets(pemeriksaan.pemeriksaan_id)).filter((sheet) => sheet.status === "diproses");

  for (const sheet of sheets) {
    try {
      await processSheet(sheet, questions);
    } catch (error) {
      await supabaseServer
        .from("lembar_jawaban")
        .update({ status: "gagal", pesan_gagal: sheetFailureMessage(error).slice(0, 300) })
        .eq("lembar_id", sheet.lembar_id);
    }
  }

  const { count } = await supabaseServer
    .from("lembar_jawaban")
    .select("lembar_id", { count: "exact", head: true })
    .eq("pemeriksaan_id", pemeriksaan.pemeriksaan_id)
    .eq("status", "diproses");
  if ((count ?? 0) === 0) {
    await supabaseServer
      .from("pemeriksaan_kertas")
      .update({ status: "ditinjau", diperbarui_at: new Date().toISOString() })
      .eq("pemeriksaan_id", pemeriksaan.pemeriksaan_id)
      .eq("status", "diproses");
  }
}

export async function deleteSheetPhotos(sheets: { lembar_id: number; storage_paths: string[] }[], reason: string) {
  const withPhotos = sheets.filter((sheet) => sheet.storage_paths.length > 0);
  if (withPhotos.length === 0) return 0;

  const { error } = await supabaseServer.storage.from(PAPER_BUCKET).remove(withPhotos.flatMap((sheet) => sheet.storage_paths));
  if (error) throw error;

  const { error: updateError } = await supabaseServer
    .from("lembar_jawaban")
    .update({ storage_paths: [], dihapus_at: new Date().toISOString() })
    .in("lembar_id", withPhotos.map((sheet) => sheet.lembar_id));
  if (updateError) throw updateError;

  console.info("Paper photos deleted", { reason, sheets: withPhotos.map((sheet) => sheet.lembar_id) });
  return withPhotos.length;
}

async function findOrCreateParticipant(kuisId: number, sesiId: number, nama: string, submittedAt: string) {
  const { data: existing } = await supabaseServer
    .from("peserta_kuis")
    .select("peserta_id, nama")
    .eq("kuis_id", kuisId);
  const match = (existing ?? []).find((row) => normalizeName(row.nama) === normalizeName(nama));
  if (match) {
    await supabaseServer
      .from("peserta_kuis")
      .update({ status: "selesai", submitted_at: submittedAt })
      .eq("peserta_id", match.peserta_id);
    return match.peserta_id as number;
  }

  const { data, error } = await supabaseServer
    .from("peserta_kuis")
    .insert({
      kuis_id: kuisId,
      sesi_id: sesiId,
      nama,
      session_token: randomUUID(),
      status: "selesai",
      submitted_at: submittedAt,
    })
    .select("peserta_id")
    .single();
  if (error) throw error;
  return data.peserta_id as number;
}

export async function savePemeriksaan(pemeriksaan: Pemeriksaan, deletePhotosNow: boolean) {
  if (pemeriksaan.status !== "ditinjau") {
    throw new PaperCheckError("Hasil baru bisa disimpan setelah semua lembar selesai diperiksa.");
  }

  const [questions, sheets] = await Promise.all([loadSelectedQuestions(pemeriksaan), loadSheets(pemeriksaan.pemeriksaan_id)]);
  if (sheets.length === 0) throw new PaperCheckError("Belum ada lembar jawaban untuk disimpan.");
  if (sheets.some((sheet) => sheet.status !== "selesai")) {
    throw new PaperCheckError("Masih ada lembar yang gagal diperiksa. Proses ulang atau hapus lembar itu dulu.");
  }
  if (sheets.some((sheet) => !sheet.siswa_nama)) {
    throw new PaperCheckError("Setiap lembar harus dipasangkan dengan nama siswa sebelum disimpan.");
  }
  const names = sheets.map((sheet) => normalizeName(sheet.siswa_nama ?? ""));
  if (new Set(names).size !== names.length) {
    throw new PaperCheckError("Ada dua lembar dengan nama siswa yang sama. Periksa lagi pasangan nama lembar.");
  }
  if (sheets.some((sheet) => sheet.lembar_nomor.some((item) => item.status === "perlu_dicek"))) {
    throw new PaperCheckError("Masih ada nomor berlabel “Perlu dicek”. Tentukan Benar atau Salah untuk setiap nomor itu.");
  }

  const poinBySoal = new Map(questions.map((soal) => [soal.soal_id, soal.poin || 10]));
  const submittedAt = new Date().toISOString();
  const { data: sesi, error: sesiError } = await supabaseServer
    .from("sesi_kuis")
    .insert({ kuis_id: pemeriksaan.kuis_id, qr_token: randomUUID(), is_active: false })
    .select("sesi_id")
    .single();
  if (sesiError) throw sesiError;

  for (const sheet of sheets) {
    const pesertaId = await findOrCreateParticipant(pemeriksaan.kuis_id, sesi.sesi_id, sheet.siswa_nama ?? "", submittedAt);
    const nomor = sheet.lembar_nomor.filter((item) => poinBySoal.has(item.soal_id));
    const score = scoreSheet(nomor.map((item) => ({ status: item.status, poin: poinBySoal.get(item.soal_id) ?? 10 }))) ?? 0;

    if (nomor.length > 0) {
      const { error: answerError } = await supabaseServer.from("jawaban_siswa").upsert(
        nomor.map((item) => ({
          peserta_id: pesertaId,
          soal_id: item.soal_id,
          kuis_id: pemeriksaan.kuis_id,
          jawaban_text: item.jawaban_terbaca,
          saved_at: submittedAt,
        })),
        { onConflict: "peserta_id,soal_id" },
      );
      if (answerError) throw answerError;
    }

    const { error: hasilError } = await supabaseServer.from("hasil_kuis").upsert(
      {
        peserta_id: pesertaId,
        kuis_id: pemeriksaan.kuis_id,
        score,
        status_kelulusan: score >= pemeriksaan.kuis.kkm ? "lulus" : "remedial",
        score_per_question: nomor.map((item) => ({
          soal_id: item.soal_id,
          is_benar: item.status === "benar",
          score: item.status === "benar" ? (poinBySoal.get(item.soal_id) ?? 10) : 0,
        })),
        grading_detail: nomor.map((item) => ({
          soal_id: item.soal_id,
          jawaban: item.jawaban_terbaca,
          is_benar: item.status === "benar",
        })),
        graded_at: submittedAt,
      },
      { onConflict: "peserta_id" },
    );
    if (hasilError) throw hasilError;
  }

  await supabaseServer.from("kuis").update({ status: "selesai" }).eq("kuis_id", pemeriksaan.kuis_id);
  await supabaseServer
    .from("pemeriksaan_kertas")
    .update({ status: "disimpan", disimpan_at: submittedAt, diperbarui_at: submittedAt })
    .eq("pemeriksaan_id", pemeriksaan.pemeriksaan_id);

  if (deletePhotosNow) {
    await deleteSheetPhotos(sheets, "guru memilih hapus saat menyimpan");
  } else {
    const hapusSetelah = new Date(Date.now() + PHOTO_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
    await supabaseServer
      .from("lembar_jawaban")
      .update({ hapus_setelah: hapusSetelah })
      .eq("pemeriksaan_id", pemeriksaan.pemeriksaan_id)
      .is("dihapus_at", null);
  }

  return sheets.length;
}
