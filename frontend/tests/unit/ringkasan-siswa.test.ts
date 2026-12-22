import { describe, expect, it } from "vitest";
import { TANPA_MAPEL, kuisBelumDikerjakan, nilaiPerMapel, peristiwaKuis, peristiwaTerbaru } from "@/lib/kelas/ringkasan-siswa";
import type { KuisSiswaDiKelas } from "@/lib/kelas/types";

function kuis(overrides: Partial<KuisSiswaDiKelas> & { id: string }): KuisSiswaDiKelas {
  return {
    judul: overrides.id,
    status: "selesai",
    totalSoal: 10,
    durasiMenit: 20,
    kkm: 75,
    joinToken: null,
    nilai: null,
    lulus: null,
    dikerjakan: false,
    ikut: false,
    kelas: { id: "k1", nama: "XI IPA 1", mataPelajaran: "Matematika", isArchived: false },
    ...overrides,
  };
}

describe("kuisBelumDikerjakan", () => {
  it("keeps open or upcoming quizzes the student has not finished, ongoing first", () => {
    const result = kuisBelumDikerjakan([
      kuis({ id: "terbit", status: "published" }),
      kuis({ id: "tunggu", status: "waiting" }),
      kuis({ id: "jalan", status: "ongoing", ikut: true }),
      kuis({ id: "tertinggal", status: "ongoing" }),
      kuis({ id: "sudah", status: "ongoing", dikerjakan: true, ikut: true }),
      kuis({ id: "selesai", status: "selesai" }),
      kuis({ id: "draf", status: "draft" }),
      kuis({ id: "arsip", status: "waiting", kelas: { id: "k2", nama: "Lama", mataPelajaran: null, isArchived: true } }),
    ]);
    expect(result.map((item) => item.id)).toEqual(["jalan", "tunggu", "terbit"]);
  });
});

describe("nilaiPerMapel", () => {
  it("groups finished quizzes by subject and averages only scored quizzes", () => {
    const result = nilaiPerMapel([
      kuis({ id: "a", nilai: 80, lulus: true, dikerjakan: true }),
      kuis({ id: "b", nilai: 75, lulus: true, dikerjakan: true, kelas: { id: "k3", nama: "XI IPA 2", mataPelajaran: "matematika", isArchived: false } }),
      kuis({ id: "c" }),
      kuis({ id: "d", status: "ongoing" }),
      kuis({ id: "e", nilai: 90, lulus: true, kelas: { id: "k4", nama: "Umum", mataPelajaran: null, isArchived: false } }),
      kuis({ id: "f", nilai: 60, lulus: false, kelas: { id: "k5", nama: "Bio", mataPelajaran: "Biologi", isArchived: false } }),
    ]);
    expect(result.map((group) => group.mapel)).toEqual(["Biologi", "Matematika", TANPA_MAPEL]);
    expect(result[1].kuis.map((item) => item.id)).toEqual(["a", "b", "c"]);
    expect(result[1].rataRata).toBe(77.5);
    expect(result[0].rataRata).toBe(60);
  });

  it("returns no groups when nothing is finished", () => {
    expect(nilaiPerMapel([kuis({ id: "x", status: "waiting" })])).toEqual([]);
  });
});

describe("pembaruan kelas siswa", () => {
  it("memilih peristiwa paling baru dan melewati waktu yang rusak", () => {
    const hasil = peristiwaTerbaru([
      { waktu: "2026-12-01T00:00:00Z", teks: "Anda bergabung ke kelas ini" },
      { waktu: "bukan tanggal", teks: "rusak" },
      { waktu: "2026-12-10T00:00:00Z", teks: "Materi baru: Fotosintesis" },
    ]);
    expect(hasil?.teks).toBe("Materi baru: Fotosintesis");
    expect(peristiwaTerbaru([])).toBeNull();
  });

  it("menamai peristiwa kuis sesuai status dan mengabaikan draf", () => {
    expect(peristiwaKuis("selesai", "Bab 1", "2026-12-10T00:00:00Z")?.teks).toBe("Nilai kuis keluar: Bab 1");
    expect(peristiwaKuis("draft", "Bab 1", "2026-12-10T00:00:00Z")).toBeNull();
  });
});
