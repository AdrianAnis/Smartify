import { describe, expect, it } from "vitest";
import { daftarTopikSchema, hasilPenjelasanSchema, permintaanPenjelasanSchema } from "@/lib/materi/konten";

const penjelasan = {
  ringkasan: "Fotosintesis mengubah cahaya menjadi energi kimia.",
  langkah: [
    { judul: "Bahan", isi: "Air dan karbon dioksida." },
    { judul: "Hasil", isi: "Glukosa dan oksigen." },
  ],
  contoh: [{ isi: "Daun di bawah matahari.", umum: true }],
  pertanyaan: [
    { pertanyaan: "Apa bahan fotosintesis?", jawaban: "Air dan karbon dioksida." },
    { pertanyaan: "Apa hasilnya?", jawaban: "Glukosa dan oksigen." },
  ],
};

describe("skema materi", () => {
  it("menerima penjelasan lengkap dan mengisi gambar kosong", () => {
    const parsed = hasilPenjelasanSchema.parse(penjelasan);
    expect(parsed.gambar).toEqual([]);
  });

  it("menolak penjelasan tanpa pertanyaan pemahaman yang cukup", () => {
    expect(hasilPenjelasanSchema.safeParse({ ...penjelasan, pertanyaan: penjelasan.pertanyaan.slice(0, 1) }).success).toBe(false);
  });

  it("membatasi jumlah usulan gambar", () => {
    const gambar = Array.from({ length: 3 }, () => ({ kata_kunci: "leaf", keterangan: "Daun" }));
    expect(hasilPenjelasanSchema.safeParse({ ...penjelasan, gambar }).success).toBe(false);
  });

  it("membatasi jumlah topik", () => {
    const topik = Array.from({ length: 9 }, (_, i) => ({ judul: `Topik ${i}`, ringkasan: "Isi" }));
    expect(daftarTopikSchema.safeParse({ topik }).success).toBe(false);
    expect(daftarTopikSchema.safeParse({ topik: [] }).success).toBe(false);
  });

  it("hanya menerima nomor topik yang wajar", () => {
    expect(permintaanPenjelasanSchema.safeParse({ topik: 0 }).success).toBe(true);
    expect(permintaanPenjelasanSchema.safeParse({ topik: -1 }).success).toBe(false);
    expect(permintaanPenjelasanSchema.safeParse({ topik: 1.5 }).success).toBe(false);
    expect(permintaanPenjelasanSchema.safeParse({ topik: 0, lain: 1 }).success).toBe(false);
  });
});
