import { describe, expect, it } from "vitest";
import { buildRekap, rekapToCsv, type RekapQuiz } from "@/lib/kelas/rekap";

const quizzes: RekapQuiz[] = [
  { kuisId: 1, id: "q-1", judul: "Kuis 1", kkm: 75 },
  { kuisId: 2, id: "q-2", judul: "Kuis 2", kkm: 70 },
];

describe("buildRekap", () => {
  it("fills missing scores with null and averages only taken quizzes", () => {
    const rekap = buildRekap(
      [
        { siswaId: 10, nama: "Citra", status: "aktif" },
        { siswaId: 11, nama: "Andi", status: "dikeluarkan" },
      ],
      quizzes,
      [
        { siswa_id: 10, kuis_id: 1, score: "80.5", status_kelulusan: "lulus" },
        { siswa_id: 10, kuis_id: 2, score: 60, status_kelulusan: "remedial" },
        { siswa_id: 11, kuis_id: 1, score: null, status_kelulusan: null },
      ],
    );

    expect(rekap.siswa.map((row) => row.nama)).toEqual(["Andi", "Citra"]);
    const citra = rekap.siswa[1];
    expect(citra.nilai).toEqual({ "q-1": 80.5, "q-2": 60 });
    expect(citra.rataRata).toBe(70.25);
    expect(citra.jumlahRemedial).toBe(1);
    const andi = rekap.siswa[0];
    expect(andi.nilai).toEqual({ "q-1": null, "q-2": null });
    expect(andi.rataRata).toBeNull();
    expect(rekap.kuis).toEqual([
      { id: "q-1", judul: "Kuis 1", kkm: 75 },
      { id: "q-2", judul: "Kuis 2", kkm: 70 },
    ]);
  });

  it("never exposes internal numeric quiz ids", () => {
    const rekap = buildRekap([], quizzes, []);
    expect(JSON.stringify(rekap)).not.toContain("kuisId");
  });
});

describe("rekapToCsv", () => {
  it("neutralizes formula injection in names and titles", () => {
    const csv = rekapToCsv(
      buildRekap(
        [{ siswaId: 1, nama: "=HYPERLINK(\"x\")", status: "aktif" }],
        [{ kuisId: 1, id: "q", judul: "+cmd", kkm: 70 }],
        [{ siswa_id: 1, kuis_id: 1, score: 90, status_kelulusan: "lulus" }],
      ),
    );
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain(`"'+cmd"`);
    expect(csv).toContain(`"90"`);
  });
});
