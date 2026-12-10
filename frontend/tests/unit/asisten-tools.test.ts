import { describe, expect, it } from "vitest";
import { quizIdFromPath } from "@/lib/asisten/context";
import { HALAMAN, TOOL_DEFINITIONS, WRITE_TOOLS, buildTautan, parseToolCall } from "@/lib/asisten/tools";

const QUIZ_ID = "3f2b8c1e-7a4d-4b9e-9c1a-2d5e6f708192";

describe("parseToolCall", () => {
  it("menolak tool di luar daftar", () => {
    for (const name of ["jalankan_sql", "hapus_kuis", "baca_file", "__proto__", "toString"]) {
      expect(parseToolCall(name, "{}").ok).toBe(false);
    }
  });

  it("menolak argumen yang bukan JSON atau ID kuis yang tidak valid", () => {
    expect(parseToolCall("baca_soal", "{bukan json").ok).toBe(false);
    expect(parseToolCall("baca_soal", JSON.stringify({ kuis_id: "1 or 1=1" })).ok).toBe(false);
    expect(parseToolCall("baca_soal", "{}").ok).toBe(false);
  });

  it("menerima argumen yang valid", () => {
    const parsed = parseToolCall("baca_hasil_ringkas", JSON.stringify({ kuis_id: QUIZ_ID }));
    expect(parsed).toEqual({ ok: true, call: { name: "baca_hasil_ringkas", args: { kuis_id: QUIZ_ID } } });
    expect(parseToolCall("cari_kuis", "").ok).toBe(true);
  });

  it("membatasi nilai tindakan yang mengubah data", () => {
    expect(parseToolCall("buat_remedial", JSON.stringify({ kuis_id: QUIZ_ID, jumlah_soal: 500 })).ok).toBe(false);
    expect(parseToolCall("buat_kisi_kisi", JSON.stringify({ kuis_id: QUIZ_ID, indikator_per_topik: 9 })).ok).toBe(false);
    expect(parseToolCall("buat_remedial", JSON.stringify({ kuis_id: QUIZ_ID, tingkat_kesulitan: "brutal" })).ok).toBe(false);
  });

  it("tidak menerima halaman di luar daftar", () => {
    expect(parseToolCall("buka_halaman", JSON.stringify({ halaman: "https://contoh.com" })).ok).toBe(false);
  });
});

describe("daftar tool", () => {
  it("setiap definisi punya aturan validasi, dan hanya kisi-kisi serta remedial yang mengubah data", () => {
    expect(TOOL_DEFINITIONS.map((tool) => tool.name).sort()).toEqual(Object.keys(WRITE_TOOLS).sort());
    const writeTools = Object.entries(WRITE_TOOLS).filter(([, jenis]) => jenis !== null).map(([name]) => name);
    expect(writeTools.sort()).toEqual(["buat_kisi_kisi", "buat_remedial"]);
  });
});

describe("buildTautan", () => {
  it("hanya menghasilkan tautan internal", () => {
    for (const key of Object.keys(HALAMAN) as (keyof typeof HALAMAN)[]) {
      const tautan = buildTautan(key, QUIZ_ID);
      expect(tautan?.href.startsWith("/")).toBe(true);
      expect(tautan?.href.startsWith("//")).toBe(false);
    }
  });

  it("halaman kuis butuh ID kuis", () => {
    expect(buildTautan("kisi_kisi", null)).toBeNull();
    expect(buildTautan("kisi_kisi", QUIZ_ID)?.href).toBe(`/dashboard/kisi-kisi/${QUIZ_ID}`);
    expect(buildTautan("beranda", null)?.href).toBe("/dashboard");
  });
});

describe("quizIdFromPath", () => {
  it("mengenali halaman yang membahas satu kuis", () => {
    expect(quizIdFromPath(`/quiz/${QUIZ_ID}`)).toBe(QUIZ_ID);
    expect(quizIdFromPath(`/quiz/${QUIZ_ID}/result`)).toBe(QUIZ_ID);
    expect(quizIdFromPath(`/dashboard/remedial/${QUIZ_ID}`)).toBe(QUIZ_ID);
    expect(quizIdFromPath(`/dashboard/pemeriksaan-kertas/${QUIZ_ID.toUpperCase()}`)).toBe(QUIZ_ID);
  });

  it("tidak memberi konteks di halaman lain", () => {
    expect(quizIdFromPath("/dashboard")).toBeNull();
    expect(quizIdFromPath("/dashboard/kisi-kisi")).toBeNull();
    expect(quizIdFromPath(`/join/${QUIZ_ID}`)).toBeNull();
  });
});
