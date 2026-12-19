import { describe, expect, it } from "vitest";
import { analyzeStudents, buildRemedialMaterial, splitQuestionCounts, topicErrorRates } from "@/lib/remedial/analysis";

const soal = [
  { soal_id: 1, topik: "Pecahan", tipe_soal: "pilihan_ganda" },
  { soal_id: 2, topik: "Pecahan", tipe_soal: "pilihan_ganda" },
  { soal_id: 3, topik: "Desimal", tipe_soal: "isian_singkat" },
];

const results = [
  { nama: "Budi", score: 33, perSoal: [{ soal_id: 1, is_benar: false }, { soal_id: 2, is_benar: false }, { soal_id: 3, is_benar: true }] },
  { nama: "Sari", score: 100, perSoal: [{ soal_id: 1, is_benar: true }, { soal_id: 2, is_benar: true }, { soal_id: 3, is_benar: true }] },
  { nama: "Ani", score: 67, perSoal: [{ soal_id: 1, is_benar: true }, { soal_id: 2, is_benar: true }, { soal_id: 3, is_benar: false }] },
];

describe("analyzeStudents", () => {
  it("menandai siswa di bawah KKM dan mengurutkan dari nilai terendah", () => {
    const students = analyzeStudents(soal, results, 75);
    expect(students.map((s) => s.nama)).toEqual(["Budi", "Ani", "Sari"]);
    expect(students.map((s) => s.belowKkm)).toEqual([true, true, false]);
    expect(students[0].topikSalah).toEqual(["Pecahan"]);
    expect(students[2].topikSalah).toEqual([]);
  });

  it("nilai tepat di KKM dianggap lulus", () => {
    const [student] = analyzeStudents(soal, [{ ...results[2], score: 75 }], 75);
    expect(student.belowKkm).toBe(false);
  });
});

describe("topicErrorRates", () => {
  it("menghitung persen salah per topik dari semua siswa, terurut dari yang tertinggi", () => {
    const rates = topicErrorRates(soal, results);
    expect(rates.map((r) => r.topik)).toEqual(["Desimal", "Pecahan"]);
    expect(rates.find((r) => r.topik === "Pecahan")?.errorRate).toBeCloseTo(2 / 6);
    expect(rates.find((r) => r.topik === "Desimal")?.errorRate).toBeCloseTo(1 / 3);
  });
});

describe("buildRemedialMaterial", () => {
  it("memuat semua soal kuis asal tanpa menyaring topik", () => {
    const material = buildRemedialMaterial([
      { topik: "Pecahan", teks_soal: "2/4 sama dengan?", kunci: "1/2", penjelasan: null },
      { topik: "Desimal", teks_soal: "0,5 dalam pecahan?", kunci: "1/2", penjelasan: "Setengah" },
    ]);
    expect(material).toContain("Topik: Pecahan");
    expect(material).toContain("Topik: Desimal");
    expect(material).toContain("Penjelasan: Setengah");
  });
});

describe("splitQuestionCounts", () => {
  it("mempertahankan perbandingan pilihan ganda dan isian", () => {
    expect(splitQuestionCounts(9, soal)).toEqual({ pilganCount: 6, isianCount: 3 });
  });

  it("menyisakan minimal satu soal untuk setiap jenis", () => {
    expect(splitQuestionCounts(2, soal)).toEqual({ pilganCount: 1, isianCount: 1 });
  });

  it("mengikuti kuis asal yang hanya satu jenis", () => {
    expect(splitQuestionCounts(5, soal.slice(0, 2))).toEqual({ pilganCount: 5, isianCount: 0 });
    expect(splitQuestionCounts(5, soal.slice(2))).toEqual({ pilganCount: 0, isianCount: 5 });
  });
});
