import type { StaticImageData } from "next/image";
import questionAnalysis from "@/public/layar/analisis-soal.webp";
import quizSettings from "@/public/layar/atur-soal.webp";
import quizResult from "@/public/layar/hasil-kuis.webp";
import studentScore from "@/public/layar/hp-nilai.webp";
import studentReview from "@/public/layar/hp-pembahasan.webp";
import studentQuestion from "@/public/layar/hp-soal.webp";
import questionReview from "@/public/layar/periksa-soal.webp";
import remedial from "@/public/layar/remedial.webp";
import scoreTable from "@/public/layar/tabel-nilai.webp";
import upload from "@/public/layar/unggah-materi.webp";

export interface Screen {
  src: StaticImageData;
  alt: string;
  phone?: boolean;
}

export const screens = {
  upload: { src: upload, alt: "Halaman unggah materi dengan satu file PDF yang sudah dipilih" },
  settings: { src: quizSettings, alt: "Pengaturan jenis soal, jumlah, tingkat kesulitan, durasi, dan KKM" },
  questions: { src: questionReview, alt: "Soal Biologi tentang kromosom dengan empat pilihan dan jawaban benarnya" },
  result: { src: quizResult, alt: "Halaman hasil kuis berisi rata-rata nilai, tingkat kelulusan, dan daftar nilai siswa" },
  scores: { src: scoreTable, alt: "Tabel nilai siswa dengan status lulus dan catatan pindah tab" },
  analysis: { src: questionAnalysis, alt: "Persentase jawaban benar untuk lima topik Biologi" },
  remedial: { src: remedial, alt: "Daftar siswa di bawah KKM yang sudah dicentang untuk ikut remedial" },
  studentQuestion: { src: studentQuestion, alt: "Siswa mengerjakan soal nomor 1 dari 5 di HP", phone: true },
  studentScore: { src: studentScore, alt: "Nilai 80 di HP siswa dengan 4 dari 5 soal benar", phone: true },
  studentReview: { src: studentReview, alt: "Jawaban siswa, kunci, dan penjelasan soal di HP", phone: true },
} satisfies Record<string, Screen>;
