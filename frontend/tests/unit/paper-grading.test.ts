import { describe, expect, it } from "vitest";
import {
  CONFIDENCE_THRESHOLD,
  gradeAnswer,
  readOptionIndex,
  scoreSheet,
  sniffImageType,
  suggestStudent,
  type PaperQuestion,
} from "@/lib/paper/grading";

const pilihan = [
  { teks: "Jakarta", is_benar: true },
  { teks: "Bandung", is_benar: false },
  { teks: "Medan", is_benar: false },
];

const pilgan: PaperQuestion = { soal_id: 1, nomor: 1, tipe: "pilihan_ganda", poin: 1, pilihan, kunci: "", alternatif: [] };
const isian: PaperQuestion = { soal_id: 2, nomor: 2, tipe: "isian_singkat", poin: 1, pilihan: [], kunci: "Garuda Pancasila", alternatif: ["Garuda"] };
const uraian: PaperQuestion = { soal_id: 3, nomor: 3, tipe: "uraian", poin: 1, pilihan: [], kunci: "", alternatif: [] };

const read = (jawaban: string, keyakinan = 0.95, penilaianAi: "benar" | "salah" | "tidak_yakin" = "tidak_yakin") => ({
  jawaban,
  keyakinan,
  penilaianAi,
});

describe("sniffImageType", () => {
  it("mengenali jpeg, png, webp dari isi file", () => {
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    const webp = new TextEncoder().encode("RIFF0000WEBPVP8 ");
    expect(sniffImageType(webp)).toBe("image/webp");
  });

  it("menolak file lain walau namanya .jpg", () => {
    expect(sniffImageType(new TextEncoder().encode("%PDF-1.7"))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode("<svg xmlns"))).toBeNull();
  });
});

describe("readOptionIndex", () => {
  it("membaca huruf pilihan dengan berbagai format", () => {
    expect(readOptionIndex("a", pilihan)).toBe(0);
    expect(readOptionIndex("(B)", pilihan)).toBe(1);
    expect(readOptionIndex("c. Medan", pilihan)).toBe(2);
  });

  it("membaca teks pilihan dan menolak huruf di luar pilihan", () => {
    expect(readOptionIndex("bandung", pilihan)).toBe(1);
    expect(readOptionIndex("E", pilihan)).toBeNull();
  });
});

describe("gradeAnswer", () => {
  it("menilai pilihan ganda sesuai kunci", () => {
    expect(gradeAnswer(pilgan, read("A")).status).toBe("benar");
    expect(gradeAnswer(pilgan, read("B")).status).toBe("salah");
    expect(gradeAnswer(pilgan, read("Z")).status).toBe("perlu_dicek");
  });

  it("menandai perlu dicek saat keyakinan rendah", () => {
    expect(gradeAnswer(pilgan, read("A", CONFIDENCE_THRESHOLD - 0.01)).status).toBe("perlu_dicek");
    expect(gradeAnswer(pilgan, read("A", CONFIDENCE_THRESHOLD)).status).toBe("benar");
  });

  it("jawaban kosong salah hanya jika terbaca yakin", () => {
    expect(gradeAnswer(isian, read("", 0.9)).status).toBe("salah");
    expect(gradeAnswer(isian, read("", 0.3)).status).toBe("perlu_dicek");
  });

  it("isian cocok dengan kunci atau alternatif, lalu mengikuti penilaian AI", () => {
    expect(gradeAnswer(isian, read("garuda")).status).toBe("benar");
    expect(gradeAnswer(isian, read("Burung garuda", 0.9, "benar")).status).toBe("benar");
    expect(gradeAnswer(isian, read("Elang", 0.9, "salah")).status).toBe("salah");
    expect(gradeAnswer(isian, read("Elang jawa", 0.9)).status).toBe("perlu_dicek");
  });

  it("soal uraian selalu diserahkan ke guru", () => {
    expect(gradeAnswer(uraian, read("Panjang sekali", 0.99, "benar")).status).toBe("perlu_dicek");
  });
});

describe("scoreSheet", () => {
  it("menghitung nilai 0 sampai 100 berdasarkan poin", () => {
    expect(scoreSheet([{ status: "benar", poin: 1 }, { status: "salah", poin: 1 }, { status: "benar", poin: 2 }])).toBe(75);
  });

  it("belum memberi nilai selama ada nomor perlu dicek", () => {
    expect(scoreSheet([{ status: "benar", poin: 1 }, { status: "perlu_dicek", poin: 1 }])).toBeNull();
    expect(scoreSheet([])).toBeNull();
  });
});

describe("suggestStudent", () => {
  const roster = ["Ahmad Fauzi", "Siti Rahma", "Siti Aminah"];

  it("menyarankan nama yang sama persis atau sebagian unik", () => {
    expect(suggestStudent("ahmad  fauzi", roster)).toBe("Ahmad Fauzi");
    expect(suggestStudent("Ahmad", roster)).toBe("Ahmad Fauzi");
  });

  it("tidak menebak saat ada lebih dari satu kemungkinan", () => {
    expect(suggestStudent("Siti", roster)).toBeNull();
    expect(suggestStudent(null, roster)).toBeNull();
  });
});
