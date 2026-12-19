import type { AnswerMode } from "./labels";

export interface ClassroomInsightStudent {
  nama: string;
  salah: number;
  total: number;
}

export interface ClassroomInsightTopic {
  materi: string;
  students?: ClassroomInsightStudent[];
  error_percentage: number;
  problematic_questions: string;
  why_difficult: string;
  strategy: string;
}

export interface ClassroomInsight {
  summary: string;
  topics: ClassroomInsightTopic[];
}

export interface QuizPilihan {
  pilihan_id: number;
  public_id: string;
  teks_pilihan: string;
  is_benar: boolean;
  urutan: number;
}

export interface QuizKunci {
  jawaban_text: string;
  kata_kunci: string[];
}

export interface QuizSoal {
  soal_id: number;
  public_id: string;
  teks_soal: string;
  tipe_soal: "pilihan_ganda" | "isian_singkat" | "uraian";
  poin: number;
  urutan: number;
  topik: string;
  concept_tags: string[];
  penjelasan: string | null;
  gambar_url: string | null;
  pilihan: QuizPilihan[];
  kunci_jawaban: QuizKunci | null;
}

export interface QuizDetail {
  kuis_id: number;
  judul: string;
  jenis_soal: string;
  tingkat_kesulitan: string;
  durasi_menit: number;
  kkm: number;
  total_soal: number;
  status: "draft" | "published" | "waiting" | "ongoing" | "selesai";
  kode_kuis: string;
  created_at: string;
  mode_jawaban: AnswerMode;
  is_remedial: boolean;
}
