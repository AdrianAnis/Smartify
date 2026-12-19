import type { NomorStatus, PaperCheckStatus, SheetStatus } from "@/lib/paper/constants";

export interface PaperSoal {
  id: string;
  nomor: number;
  teks: string;
  tipe: string;
}

export interface PaperNomor {
  soalId: string;
  nomor: number;
  jawaban: string;
  keyakinan: number;
  status: NomorStatus;
  keterangan: string;
  diubahGuru: boolean;
}

export interface PaperSheet {
  id: string;
  siswa: string | null;
  namaTerbaca: string | null;
  saranSiswa: string | null;
  status: SheetStatus;
  pesanGagal: string | null;
  jumlahFoto: number;
  nilai: number | null;
  nomor: PaperNomor[];
}

export interface PaperDetail {
  pemeriksaan: { id: string; status: PaperCheckStatus; daftarSiswa: string[]; soalDipilih: string[] };
  kuis: { id: string; judul: string; kkm: number };
  soal: (PaperSoal & { kunci: string })[];
  lembar: PaperSheet[];
}

export interface PaperQuota {
  limit: number | null;
  used: number;
}

export interface PaperOverview {
  kuis: { id: string; judul: string; kkm: number; status: string };
  soal: PaperSoal[];
  detail: PaperDetail | null;
  kuota: PaperQuota;
}

export const PAPER_STEPS = ["Siapkan", "Unggah lembar", "Tinjau hasil"];
