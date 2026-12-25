import { randomUUID } from "node:crypto";
import { hashSync } from "bcryptjs";
import { generateKodeGabung } from "@/lib/kelas/kode.server";
import { defaultTahunAjaran } from "@/lib/kelas/rules";
import { createQuizWithQuestions } from "@/lib/quiz/create-quiz";
import type { GeneratedQuestion } from "@/lib/quiz/generate-questions";
import { supabaseServer } from "@/lib/supabase/server";

const PLAN_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

export interface Account {
  id: number;
  nama: string;
  email: string;
  password: string;
}

function question(teks_soal: string, kunci_jawaban: string, pengecoh: string[] = []): GeneratedQuestion {
  const isMultipleChoice = pengecoh.length > 0;
  return {
    teks_soal,
    tipe_soal: isMultipleChoice ? "pilihan_ganda" : "isian_singkat",
    pilihan: isMultipleChoice
      ? [kunci_jawaban, ...pengecoh].map((teks) => ({ teks, is_benar: teks === kunci_jawaban }))
      : [],
    kunci_jawaban,
    jawaban_alternatif: [],
    penjelasan: `Jawaban yang benar adalah ${kunci_jawaban}.`,
    topik: "Hukum Newton",
    concept_tags: ["gaya"],
    gambar: null,
  };
}

const QUESTIONS = [
  question("Satuan gaya dalam Sistem Internasional adalah", "Newton", ["Joule", "Watt", "Pascal"]),
  question("Benda diam tetap diam jika tidak ada gaya luar. Pernyataan ini adalah hukum Newton", "Pertama", ["Kedua", "Ketiga"]),
  question("Hasil bagi gaya terhadap massa disebut", "percepatan"),
];

export const CORRECT_ANSWERS = QUESTIONS.map((item) => item.kunci_jawaban);

async function createUser(role: "guru" | "siswa", nama: string): Promise<Account> {
  const email = `${randomUUID()}@e2e.test`;
  const password = randomUUID();
  const { data, error } = await supabaseServer
    .from("users")
    .insert({ role, nama, email, password_hash: hashSync(password) })
    .select("user_id")
    .single();
  if (error) throw error;
  return { id: data.user_id as number, nama, email, password };
}

export function createStudent(nama: string) {
  return createUser("siswa", nama);
}

export async function createTeacher(nama: string) {
  const teacher = await createUser("guru", nama);
  const { error } = await supabaseServer.rpc("activate_enterprise", {
    p_user_id: teacher.id,
    p_ends_at: new Date(Date.now() + PLAN_DURATION_MS).toISOString(),
  });
  if (error) throw error;
  return teacher;
}

export async function createKelas(teacher: Account, nama: string, members: Account[]) {
  const { data: kelas, error: kelasError } = await supabaseServer
    .from("kelas")
    .insert({
      guru_id: teacher.id,
      nama,
      jenjang: "SMA",
      mata_pelajaran: "Fisika",
      tahun_ajaran: defaultTahunAjaran(),
      kode_gabung: generateKodeGabung(),
    })
    .select("kelas_id, public_id")
    .single();
  if (kelasError) throw kelasError;

  const { error: anggotaError } = await supabaseServer
    .from("kelas_anggota")
    .insert(members.map((member) => ({ kelas_id: kelas.kelas_id, siswa_id: member.id })));
  if (anggotaError) throw anggotaError;

  return { id: kelas.kelas_id as number, publicId: kelas.public_id as string };
}

export function createQuiz(teacher: Account, title: string, kelasId?: number) {
  return createQuizWithQuestions({
    guruId: teacher.id,
    title,
    type: "campuran",
    difficulty: "medium",
    durasiMenit: 10,
    kkm: 75,
    pilganCount: QUESTIONS.filter((item) => item.tipe_soal === "pilihan_ganda").length,
    isianCount: QUESTIONS.filter((item) => item.tipe_soal === "isian_singkat").length,
    questions: QUESTIONS,
    kelasId,
  });
}

export async function activeToken(quizId: string) {
  const { data, error } = await supabaseServer
    .from("sesi_kuis")
    .select("qr_token, kuis!inner(public_id)")
    .eq("kuis.public_id", quizId)
    .eq("is_active", true)
    .single();
  if (error) throw error;
  return data.qr_token as string;
}
