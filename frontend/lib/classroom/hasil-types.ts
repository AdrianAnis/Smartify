export interface PilihanPembahasan {
  pilihanId: number;
  teks: string;
  benar: boolean;
}

export interface ReviewQuestion {
  soalId: number;
  urutan: number;
  teksSoal: string;
  gambarUrl: string | null;
  tipeSoal: string;
  topik: string;
  penjelasan: string;
  studentAnswer: string;
  isBenar: boolean;
  correctAnswer: string;
  pilihan: PilihanPembahasan[];
}

export interface ResultData {
  nama: string;
  judul: string;
  kkm: number;
  totalSoal: number;
  score: number;
  statusKelulusan: "lulus" | "remedial";
  gradedAt: string;
  correctCount: number;
  kuisKelas: boolean;
  reviewAvailable: boolean;
  reviewQuestions: ReviewQuestion[];
}
