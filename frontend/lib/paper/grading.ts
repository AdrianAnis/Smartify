import { normalizeName } from "@/lib/classroom/names";
import { OPTION_LETTERS, type NomorStatus, type PhotoType } from "./constants";

export const CONFIDENCE_THRESHOLD = 0.7;

export interface PaperQuestion {
  soal_id: number;
  nomor: number;
  tipe: "pilihan_ganda" | "isian_singkat" | "uraian";
  poin: number;
  pilihan: { teks: string; is_benar: boolean }[];
  kunci: string;
  alternatif: string[];
}

export interface ReadAnswer {
  jawaban: string;
  keyakinan: number;
  penilaianAi: "benar" | "salah" | "tidak_yakin";
}

export interface GradedAnswer {
  status: NomorStatus;
  keterangan: string;
  jawabanTeks: string;
}

export function sniffImageType(bytes: Uint8Array): PhotoType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length >= 8 &&
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => bytes[index] === value)
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export function readOptionIndex(raw: string, pilihan: { teks: string }[]) {
  const text = raw.trim();
  const letter = /^\(?([a-e])(?:[).:]|\s|$)/i.exec(text);
  if (letter) {
    const index = OPTION_LETTERS.indexOf(letter[1].toUpperCase());
    return index < pilihan.length ? index : null;
  }
  const normalized = normalizeName(text);
  if (!normalized) return null;
  const index = pilihan.findIndex((option) => normalizeName(option.teks) === normalized);
  return index >= 0 ? index : null;
}

function optionLabel(index: number, pilihan: { teks: string }[]) {
  return `${OPTION_LETTERS[index]}. ${pilihan[index]?.teks ?? ""}`.trim();
}

export function gradeAnswer(question: PaperQuestion, read: ReadAnswer): GradedAnswer {
  const jawaban = read.jawaban.trim();
  const confident = read.keyakinan >= CONFIDENCE_THRESHOLD;

  if (question.tipe === "uraian") {
    return { status: "perlu_dicek", keterangan: "Soal uraian dinilai langsung oleh guru", jawabanTeks: jawaban };
  }
  if (!jawaban) {
    return confident
      ? { status: "salah", keterangan: "Tidak dijawab", jawabanTeks: "" }
      : { status: "perlu_dicek", keterangan: "Jawaban tidak terbaca", jawabanTeks: "" };
  }
  if (!confident) {
    return { status: "perlu_dicek", keterangan: "Tulisan kurang jelas, cek langsung di foto", jawabanTeks: jawaban };
  }

  if (question.tipe === "pilihan_ganda") {
    const chosen = readOptionIndex(jawaban, question.pilihan);
    if (chosen === null) {
      return { status: "perlu_dicek", keterangan: "Pilihan siswa tidak dikenali", jawabanTeks: jawaban };
    }
    const correct = question.pilihan.findIndex((option) => option.is_benar);
    const jawabanTeks = question.pilihan[chosen].teks;
    return chosen === correct
      ? { status: "benar", keterangan: `Memilih ${OPTION_LETTERS[chosen]}, sama dengan kunci`, jawabanTeks }
      : { status: "salah", keterangan: `Memilih ${OPTION_LETTERS[chosen]}, kunci ${optionLabel(correct, question.pilihan)}`, jawabanTeks };
  }

  const accepted = [question.kunci, ...question.alternatif].map(normalizeName).filter(Boolean);
  if (accepted.includes(normalizeName(jawaban))) {
    return { status: "benar", keterangan: "Sama dengan kunci", jawabanTeks: jawaban };
  }
  if (read.penilaianAi === "benar") {
    return { status: "benar", keterangan: "Jawaban mendekati kunci", jawabanTeks: jawaban };
  }
  if (read.penilaianAi === "salah") {
    return { status: "salah", keterangan: "Berbeda dengan kunci", jawabanTeks: jawaban };
  }
  return { status: "perlu_dicek", keterangan: "Sistem ragu, cek langsung di foto", jawabanTeks: jawaban };
}

export function scoreSheet(items: { status: NomorStatus; poin: number }[]) {
  if (items.length === 0 || items.some((item) => item.status === "perlu_dicek")) return null;
  const max = items.reduce((sum, item) => sum + item.poin, 0);
  const earned = items.filter((item) => item.status === "benar").reduce((sum, item) => sum + item.poin, 0);
  return max > 0 ? Number(((earned / max) * 100).toFixed(2)) : 0;
}

export function suggestStudent(nameRead: string | null, roster: string[]) {
  if (!nameRead) return null;
  const read = normalizeName(nameRead);
  if (!read) return null;
  const exact = roster.find((nama) => normalizeName(nama) === read);
  if (exact) return exact;

  const readTokens = new Set(read.split(" "));
  const partial = roster.filter((nama) => {
    const tokens = normalizeName(nama).split(" ");
    return tokens.every((token) => readTokens.has(token)) || [...readTokens].every((token) => tokens.includes(token));
  });
  return partial.length === 1 ? partial[0] : null;
}

export function describeKey(question: PaperQuestion) {
  if (question.tipe === "pilihan_ganda") {
    const correct = question.pilihan.findIndex((option) => option.is_benar);
    return correct >= 0 ? optionLabel(correct, question.pilihan) : "";
  }
  return question.kunci;
}
