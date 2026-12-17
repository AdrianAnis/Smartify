import { describe, expect, it } from "vitest";
import {
  WEAK_TOPIC_THRESHOLD,
  analyzeStudents,
  defaultFocusTopics,
  focusTopics,
  pickResults,
  splitQuestionCounts,
  topicErrorRates,
  topicInfos,
  weakTopics,
} from "@/lib/remedial/analysis";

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

describe("weakTopics", () => {
  it("hanya memilih topik dengan tingkat salah di atas ambang", () => {
    const rates = topicErrorRates(soal, results);
    expect(rates.find((r) => r.topik === "Pecahan")?.errorRate).toBeCloseTo(2 / 6);
    expect(rates.find((r) => r.topik === "Desimal")?.errorRate).toBeCloseTo(1 / 3);
    expect(weakTopics(rates)).toEqual(["Desimal", "Pecahan"]);
    expect(weakTopics([{ topik: "Pas", errorRate: WEAK_TOPIC_THRESHOLD }])).toEqual([]);
  });
});

describe("focusTopics", () => {
  const students = analyzeStudents(soal, results, 75);
  const topics = topicInfos(soal);

  it("menghitung jumlah soal per topik", () => {
    expect(topics).toEqual([
      { topik: "Pecahan", soalCount: 2 },
      { topik: "Desimal", soalCount: 1 },
    ]);
  });

  it("menghitung persen salah hanya dari siswa yang dipilih", () => {
    const all = focusTopics(students, topics);
    expect(all.map((item) => item.topik)).toEqual(["Desimal", "Pecahan"]);
    expect(all[0].errorRate).toBeCloseTo(1 / 3);
    expect(all[1].errorRate).toBeCloseTo(2 / 6);

    const onlyBudi = focusTopics(students.filter((s) => s.nama === "Budi"), topics);
    expect(onlyBudi[0]).toMatchObject({ topik: "Pecahan", salah: 2, errorRate: 1 });
    expect(onlyBudi[1]).toMatchObject({ topik: "Desimal", salah: 0, errorRate: 0 });
  });

  it("menyarankan topik di atas ambang, atau satu topik terlemah bila tidak ada", () => {
    expect(defaultFocusTopics(focusTopics(students, topics))).toEqual(["Desimal", "Pecahan"]);
    const ringan = [{ topik: "A", soalCount: 10, salah: 2, errorRate: 0.2 }, { topik: "B", soalCount: 10, salah: 1, errorRate: 0.1 }];
    expect(defaultFocusTopics(ringan)).toEqual(["A"]);
    expect(defaultFocusTopics(focusTopics([students[2]], topics))).toEqual([]);
  });
});

describe("pickResults", () => {
  it("mencocokkan nama tanpa peduli huruf besar dan spasi", () => {
    expect(pickResults(results, ["  budi ", "ANI"]).map((r) => r.nama)).toEqual(["Budi", "Ani"]);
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
