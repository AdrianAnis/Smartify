import { safeCell } from "@/lib/export/safe-cell";
import type { RekapKuis, RekapResponse, RekapSiswa, StatusAnggota } from "./types";

export interface RekapViewRow {
  siswa_id: number;
  kuis_id: number;
  score: number | string | null;
  status_kelulusan: string | null;
}

export interface RekapMember {
  siswaId: number;
  nama: string;
  status: StatusAnggota;
}

export interface RekapQuiz extends RekapKuis {
  kuisId: number;
}

function toScore(value: number | string | null) {
  if (value === null) return null;
  const score = typeof value === "number" ? value : Number(value);
  return Number.isFinite(score) ? Math.round(score * 100) / 100 : null;
}

export function buildRekap(members: RekapMember[], quizzes: RekapQuiz[], rows: RekapViewRow[]): RekapResponse {
  const byStudent = new Map<number, Map<number, RekapViewRow>>();
  for (const row of rows) {
    const perQuiz = byStudent.get(row.siswa_id) ?? new Map<number, RekapViewRow>();
    perQuiz.set(row.kuis_id, row);
    byStudent.set(row.siswa_id, perQuiz);
  }

  const siswa: RekapSiswa[] = members.map((member) => {
    const perQuiz = byStudent.get(member.siswaId);
    const nilai: Record<string, number | null> = {};
    const scores: number[] = [];
    let jumlahRemedial = 0;

    for (const quiz of quizzes) {
      const row = perQuiz?.get(quiz.kuisId);
      const score = row ? toScore(row.score) : null;
      nilai[quiz.id] = score;
      if (score !== null) scores.push(score);
      if (row?.status_kelulusan === "remedial") jumlahRemedial += 1;
    }

    const rataRata = scores.length
      ? Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 100) / 100
      : null;

    return { siswaId: String(member.siswaId), nama: member.nama, status: member.status, nilai, rataRata, jumlahRemedial };
  });

  return {
    kuis: quizzes.map(({ id, judul, kkm }) => ({ id, judul, kkm })),
    siswa: siswa.sort((a, b) => a.nama.localeCompare(b.nama, "id")),
  };
}

const STATUS_LABEL: Record<StatusAnggota, string> = {
  aktif: "Aktif",
  keluar: "Keluar",
  dikeluarkan: "Dikeluarkan",
};

function csvCell(value: string) {
  return `"${safeCell(value).replace(/"/g, '""')}"`;
}

function formatScore(score: number | null) {
  return score === null ? "-" : String(score);
}

export function rekapToCsv(rekap: RekapResponse) {
  const header = ["Nama", "Status", ...rekap.kuis.map((kuis) => kuis.judul), "Rata-rata", "Jumlah remedial"];
  const lines = rekap.siswa.map((row) => [
    row.nama,
    STATUS_LABEL[row.status],
    ...rekap.kuis.map((kuis) => formatScore(row.nilai[kuis.id] ?? null)),
    formatScore(row.rataRata),
    String(row.jumlahRemedial),
  ]);
  return `\uFEFF${[header, ...lines].map((line) => line.map(csvCell).join(",")).join("\n")}`;
}
