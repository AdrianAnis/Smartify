import { describe, expect, it } from "vitest";
import { validateKisiOutput } from "@/lib/kisi-kisi/generate";
import { buildKisiTable } from "@/lib/kisi-kisi/table";

const questions = [
  { nomor: 1, teks: "2/4 sama dengan?", tipe: "pilihan_ganda", topik: "Pecahan", kunci: "1/2" },
  { nomor: 2, teks: "0,5 dalam pecahan?", tipe: "isian_singkat", topik: "Desimal", kunci: "1/2" },
];

const validOutput = {
  indikator: [
    { kode: "I1", topik: "Pecahan", teks: "Menyederhanakan pecahan biasa" },
    { kode: "I2", topik: "Desimal", teks: "Mengubah desimal menjadi pecahan" },
  ],
  soal: [
    { nomor: 1, indikator: "I1", level: "C2" },
    { nomor: 2, indikator: "I2", level: "C3" },
  ],
};

describe("validateKisiOutput", () => {
  it("menerima keluaran yang lengkap dan konsisten", () => {
    const result = validateKisiOutput(validOutput, { questions });
    expect("isi" in result && result.isi.soal.map((s) => s.tipe)).toEqual(["pilihan_ganda", "isian_singkat"]);
  });

  it("menolak soal yang tidak dipetakan atau beda topik", () => {
    const missing = validateKisiOutput({ ...validOutput, soal: [validOutput.soal[0]] }, { questions });
    expect("errors" in missing && missing.errors.join(" ")).toContain("soal tanpa indikator: 2");

    const wrongTopic = validateKisiOutput(
      { ...validOutput, soal: [validOutput.soal[0], { nomor: 2, indikator: "I1", level: "C1" }] },
      { questions },
    );
    expect("errors" in wrongTopic && wrongTopic.errors.join(" ")).toContain("beda topik");
  });

  it("menolak indikator melebihi batas per topik", () => {
    const tooMany = validateKisiOutput(
      { ...validOutput, indikator: [
          ...validOutput.indikator,
          { kode: "I3", topik: "Pecahan", teks: "Membandingkan dua pecahan" },
          { kode: "I4", topik: "Pecahan", teks: "Menjumlahkan dua pecahan" },
          { kode: "I5", topik: "Pecahan", teks: "Mengurangkan dua pecahan" },
        ] },
      { questions },
    );
    expect("errors" in tooMany && tooMany.errors.join(" ")).toContain("maksimal 3");
  });
});

describe("buildKisiTable", () => {
  const result = validateKisiOutput(validOutput, { questions });
  if (!("isi" in result)) throw new Error("fixture tidak valid");

  it("berisi satu baris per nomor soal dengan topik, indikator, level, dan bentuk soal", () => {
    const table = buildKisiTable(result.isi);
    expect(table.headers).toEqual(["No. soal", "Topik", "Indikator soal", "Level kognitif", "Bentuk soal"]);
    expect(table.rows).toHaveLength(2);
    expect(table.rows[0]).toEqual(["1", "Pecahan", "Menyederhanakan pecahan biasa", "C2 Memahami", "Pilihan Ganda"]);
    expect(table.rows[1][4]).toBe("Isian Singkat");
  });
});
