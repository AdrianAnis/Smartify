import { describe, expect, it } from "vitest";
import { parseGeneratedOutput } from "@/lib/quiz/generate-questions";

const input = { pilganCount: 1, isianCount: 1 };

const pilganItem = {
  teks_soal: "Apa ibu kota Indonesia?",
  tipe_soal: "pilihan_ganda",
  pilihan: [
    { teks: "Jakarta", is_benar: true },
    { teks: "Bandung", is_benar: false },
    { teks: "Surabaya", is_benar: false },
    { teks: "Medan", is_benar: false },
  ],
  kunci_jawaban: "",
  jawaban_alternatif: [],
  penjelasan: "Jakarta adalah ibu kota negara.",
  topik: "Geografi",
  concept_tags: ["ibu kota"],
};

const isianItem = {
  teks_soal: "Lambang negara Indonesia adalah?",
  tipe_soal: "isian_singkat",
  pilihan: [],
  kunci_jawaban: "Garuda Pancasila",
  jawaban_alternatif: ["Garuda"],
  penjelasan: "Garuda Pancasila adalah lambang negara.",
  topik: "Geografi",
  concept_tags: ["lambang negara"],
};

const validOutput = {
  topik_materi: ["Geografi"],
  soal: [pilganItem, isianItem],
};

describe("parseGeneratedOutput", () => {
  it("menerima output yang valid dan menyusun soal pilihan ganda dengan kunci", () => {
    const result = parseGeneratedOutput(validOutput, input);
    expect(result.errors).toEqual([]);
    expect(result.questions).toHaveLength(2);
    expect(result.questions[0].kunci_jawaban).toBe("Jakarta");
    expect(result.questions[1].kunci_jawaban).toBe("Garuda Pancasila");
    expect(result.questions[1].jawaban_alternatif).toEqual(["Garuda"]);
  });

  it("menolak pilihan ganda dengan dua jawaban benar", () => {
    const broken = {
      ...pilganItem,
      pilihan: pilganItem.pilihan.map((p) => ({ ...p, is_benar: true })),
    };
    const result = parseGeneratedOutput({ ...validOutput, soal: [broken, isianItem] }, input);
    expect(result.errors.some((e) => e.includes("harus tepat 1 jawaban benar"))).toBe(true);
  });

  it("menolak soal dengan topik di luar topik_materi", () => {
    const result = parseGeneratedOutput(
      { ...validOutput, soal: [{ ...pilganItem, topik: "Sejarah" }, isianItem] },
      input,
    );
    expect(result.errors.some((e) => e.includes("topik tidak ada di topik_materi"))).toBe(true);
  });

  it("menolak struktur yang tidak sesuai skema", () => {
    const result = parseGeneratedOutput({ topik_materi: ["Geografi"] }, input);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.questions).toEqual([]);
  });

  it("menolak jumlah soal yang kurang dari permintaan", () => {
    const result = parseGeneratedOutput({ topik_materi: ["Geografi"], soal: [isianItem] }, input);
    expect(result.errors.some((e) => e.includes("soal pilihan ganda valid hanya 0 dari 1"))).toBe(true);
  });

  it("menolak kunci isian singkat yang terlalu panjang", () => {
    const longItem = { ...isianItem, kunci_jawaban: "satu dua tiga empat lima enam tujuh" };
    const result = parseGeneratedOutput({ ...validOutput, soal: [pilganItem, longItem] }, input);
    expect(result.errors.some((e) => e.includes("terlalu panjang"))).toBe(true);
  });
});
