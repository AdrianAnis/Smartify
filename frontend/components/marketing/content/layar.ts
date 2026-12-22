import type { StaticImageData } from "next/image";
import classMembers from "@/public/layar/anggota-kelas.webp";
import questionAnalysis from "@/public/layar/analisis-soal.webp";
import classList from "@/public/layar/kelas-guru.webp";
import classMaterials from "@/public/layar/materi-kelas.webp";
import studentJoin from "@/public/layar/hp-gabung.webp";
import studentMaterial from "@/public/layar/hp-materi.webp";
import quizSettings from "@/public/layar/atur-soal.webp";
import quizResult from "@/public/layar/hasil-kuis.webp";
import studentScore from "@/public/layar/hp-nilai.webp";
import studentProfile from "@/public/layar/hp-profil.webp";
import studentReview from "@/public/layar/hp-pembahasan.webp";
import studentQuestion from "@/public/layar/hp-soal.webp";
import questionReview from "@/public/layar/periksa-soal.webp";
import classRecap from "@/public/layar/rekap-kelas.webp";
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
  remedial: { src: remedial, alt: "Daftar siswa di bawah KKM yang sudah ditandai untuk ikut remedial" },
  studentQuestion: { src: studentQuestion, alt: "Siswa mengerjakan soal nomor 1 dari 5 di HP", phone: true },
  studentScore: { src: studentScore, alt: "Nilai 80 di HP siswa dengan 4 dari 5 soal benar", phone: true },
  studentReview: { src: studentReview, alt: "Jawaban siswa, kunci, dan penjelasan soal di HP", phone: true },
  classList: { src: classList, alt: "Daftar kelas guru berisi empat kartu kelas dengan warna dan gambar sesuai mata pelajaran" },
  classMaterials: { src: classMaterials, alt: "Tab Materi kelas XI IPA 2 berisi dua PDF materi beserta jumlah topiknya" },
  classMembers: { src: classMembers, alt: "Tab Anggota kelas XI IPA 2 dengan tiga permintaan bergabung yang menunggu diterima" },
  classRecap: { src: classRecap, alt: "Rekap nilai kelas XI IPA 2 dari dua kuis, lengkap dengan rata-rata dan jumlah remedial tiap siswa" },
  studentProfile: { src: studentProfile, alt: "Langkah pertama profil siswa di HP: memilih hobi seperti sepak bola, musik, dan main game", phone: true },
  studentJoin: { src: studentJoin, alt: "Halaman gabung kelas di HP siswa dengan kode kelas yang sudah terisi", phone: true },
  studentMaterial: {
    src: studentMaterial,
    alt: "Penjelasan topik Kromosom dan gen di HP siswa dengan perumpamaan tim sepak bola",
    phone: true,
  },
} satisfies Record<string, Screen>;
