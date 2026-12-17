import { normalizeName } from "@/lib/classroom/names";

export const WEAK_TOPIC_THRESHOLD = 0.3;
const TOPICS_PER_STUDENT = 3;

export interface RemedialSourceSoal {
  soal_id: number;
  topik: string;
  tipe_soal: string;
}

export interface RemedialSourceResult {
  nama: string;
  score: number;
  perSoal: { soal_id: number; is_benar: boolean }[];
}

export interface RemedialStudent {
  nama: string;
  score: number;
  belowKkm: boolean;
  topikSalah: string[];
  salahPerTopik: Record<string, number>;
}

export interface TopicErrorRate {
  topik: string;
  errorRate: number;
}

export function analyzeStudents(
  soal: RemedialSourceSoal[],
  results: RemedialSourceResult[],
  kkm: number,
): RemedialStudent[] {
  const topikBySoal = new Map(soal.map((item) => [item.soal_id, item.topik]));
  return results
    .map((result) => {
      const wrongPerTopic = new Map<string, number>();
      for (const answer of result.perSoal) {
        const topik = topikBySoal.get(answer.soal_id);
        if (!topik || answer.is_benar) continue;
        wrongPerTopic.set(topik, (wrongPerTopic.get(topik) ?? 0) + 1);
      }
      return {
        nama: result.nama,
        score: result.score,
        belowKkm: result.score < kkm,
        topikSalah: [...wrongPerTopic.entries()]
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .slice(0, TOPICS_PER_STUDENT)
          .map(([topik]) => topik),
        salahPerTopik: Object.fromEntries(wrongPerTopic),
      };
    })
    .sort((a, b) => a.score - b.score || a.nama.localeCompare(b.nama));
}

export interface TopicInfo {
  topik: string;
  soalCount: number;
}

export interface TopicFocus extends TopicInfo {
  salah: number;
  errorRate: number;
}

export function topicInfos(soal: RemedialSourceSoal[]): TopicInfo[] {
  const counts = new Map<string, number>();
  for (const item of soal) counts.set(item.topik, (counts.get(item.topik) ?? 0) + 1);
  return [...counts.entries()].map(([topik, soalCount]) => ({ topik, soalCount }));
}

export function focusTopics(students: Pick<RemedialStudent, "salahPerTopik">[], topics: TopicInfo[]): TopicFocus[] {
  return topics
    .map(({ topik, soalCount }) => {
      const salah = students.reduce((sum, student) => sum + (student.salahPerTopik[topik] ?? 0), 0);
      const chances = students.length * soalCount;
      return { topik, soalCount, salah, errorRate: chances > 0 ? salah / chances : 0 };
    })
    .sort((a, b) => b.errorRate - a.errorRate || a.topik.localeCompare(b.topik));
}

export function defaultFocusTopics(focus: TopicFocus[]) {
  const weak = focus.filter((item) => item.errorRate > WEAK_TOPIC_THRESHOLD);
  if (weak.length > 0) return weak.map((item) => item.topik);
  return focus[0] && focus[0].errorRate > 0 ? [focus[0].topik] : [];
}

export function topicErrorRates(soal: RemedialSourceSoal[], results: RemedialSourceResult[]): TopicErrorRate[] {
  const topikBySoal = new Map(soal.map((item) => [item.soal_id, item.topik]));
  const totals = new Map<string, { wrong: number; total: number }>();
  for (const result of results) {
    for (const answer of result.perSoal) {
      const topik = topikBySoal.get(answer.soal_id);
      if (!topik) continue;
      const entry = totals.get(topik) ?? { wrong: 0, total: 0 };
      entry.total += 1;
      if (!answer.is_benar) entry.wrong += 1;
      totals.set(topik, entry);
    }
  }
  return [...totals.entries()]
    .map(([topik, { wrong, total }]) => ({ topik, errorRate: total > 0 ? wrong / total : 0 }))
    .sort((a, b) => b.errorRate - a.errorRate || a.topik.localeCompare(b.topik));
}

export function weakTopics(rates: TopicErrorRate[]) {
  return rates.filter((rate) => rate.errorRate > WEAK_TOPIC_THRESHOLD).map((rate) => rate.topik);
}

export function pickResults(results: RemedialSourceResult[], names: string[]) {
  const wanted = new Set(names.map(normalizeName));
  return results.filter((result) => wanted.has(normalizeName(result.nama)));
}

export function splitQuestionCounts(total: number, soal: RemedialSourceSoal[]) {
  const pilgan = soal.filter((item) => item.tipe_soal === "pilihan_ganda").length;
  const isian = soal.filter((item) => item.tipe_soal === "isian_singkat").length;
  if (isian === 0) return { pilganCount: total, isianCount: 0 };
  if (pilgan === 0) return { pilganCount: 0, isianCount: total };
  if (total < 2) return { pilganCount: total, isianCount: 0 };
  const pilganCount = Math.min(total - 1, Math.max(1, Math.round((total * pilgan) / (pilgan + isian))));
  return { pilganCount, isianCount: total - pilganCount };
}

export function buildRemedialMaterial(
  soal: { topik: string; teks_soal: string; kunci: string; penjelasan: string | null; gambar?: string }[],
  topics: string[],
) {
  const wanted = new Set(topics);
  return soal
    .filter((item) => wanted.has(item.topik))
    .map((item) =>
      [`Topik: ${item.topik}`, item.gambar ? `Gambar: ${item.gambar}` : "", `Soal: ${item.teks_soal}`, `Jawaban benar: ${item.kunci}`, item.penjelasan ? `Penjelasan: ${item.penjelasan}` : ""]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n");
}
