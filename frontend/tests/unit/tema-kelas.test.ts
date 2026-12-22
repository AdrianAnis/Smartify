import { describe, expect, it } from "vitest";
import { kelasUpdateSchema } from "@/lib/kelas/rules";
import { WARNA_ARSIP, WARNA_KELAS, bacaPilihanTema, temaKelas } from "@/lib/kelas/tema";

const kelas = (mataPelajaran: string | null, isArchived = false) => ({ id: "a1b2", mataPelajaran, isArchived });

describe("tema kelas", () => {
  it("memilih motif dari mata pelajaran tanpa peduli huruf besar", () => {
    expect(temaKelas(kelas("Matematika Wajib")).motif).toBe("angka");
    expect(temaKelas(kelas("FISIKA")).motif).toBe("atom");
    expect(temaKelas(kelas("Bahasa Inggris")).motif).toBe("huruf");
    expect(temaKelas(kelas("PJOK")).motif).toBe("lintasan");
  });

  it("memakai pola dan warna tetap untuk mapel yang tidak dikenal", () => {
    const a = temaKelas(kelas(null));
    expect(a.motif).toBe("pola");
    expect(temaKelas(kelas(null))).toEqual(a);
  });

  it("memberi warna arsip untuk kelas yang diarsipkan", () => {
    expect(temaKelas(kelas("Kimia", true)).warna).toBe(WARNA_ARSIP);
  });

  it("memakai pilihan guru bila ada", () => {
    const tema = temaKelas({ ...kelas("Fisika"), tema: { warna: "jingga", motif: "nada" } });
    expect(tema).toEqual({ warna: WARNA_KELAS.jingga, motif: "nada" });
    expect(temaKelas({ ...kelas("Fisika"), tema: { warna: null, motif: null } }).motif).toBe("atom");
  });

  it("mengabaikan nilai tema yang tidak dikenal dari database", () => {
    expect(bacaPilihanTema("ungu", "roket")).toEqual({ warna: null, motif: null });
    expect(bacaPilihanTema("teal", "atom")).toEqual({ warna: "teal", motif: "atom" });
  });

  it("menolak tema di luar daftar saat mengubah kelas", () => {
    expect(kelasUpdateSchema.safeParse({ tema_warna: "ungu" }).success).toBe(false);
    expect(kelasUpdateSchema.safeParse({ tema_motif: "roket" }).success).toBe(false);
    expect(kelasUpdateSchema.safeParse({ tema_warna: null, tema_motif: "atom" }).success).toBe(true);
  });
});
