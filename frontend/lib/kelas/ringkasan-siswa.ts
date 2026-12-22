import type { KuisSiswa, KuisSiswaDiKelas, NilaiMapel, StatusKuis } from "./types";

export const KELAS_TERBARU_LIMIT = 5;

export interface PeristiwaKelas {
  waktu: string;
  teks: string;
}

const LABEL_KUIS: Partial<Record<StatusKuis, string>> = {
  published: "Kuis baru",
  waiting: "Ruang tunggu kuis dibuka",
  ongoing: "Kuis sedang berlangsung",
  selesai: "Nilai kuis keluar",
};

export function peristiwaKuis(status: StatusKuis, judul: string, waktu: string): PeristiwaKelas | null {
  const label = LABEL_KUIS[status];
  return label ? { waktu, teks: `${label}: ${judul}` } : null;
}

export function peristiwaTerbaru(items: PeristiwaKelas[]): PeristiwaKelas | null {
  let terbaru: PeristiwaKelas | null = null;
  for (const item of items) {
    const waktu = Date.parse(item.waktu);
    if (Number.isNaN(waktu)) continue;
    if (!terbaru || waktu > Date.parse(terbaru.waktu)) terbaru = item;
  }
  return terbaru;
}

export const TANPA_MAPEL = "Tanpa mata pelajaran";

const URUTAN_BELUM_DIKERJAKAN: Partial<Record<StatusKuis, number>> = { ongoing: 0, waiting: 1, published: 2 };

export function masihBisaDikerjakan(kuis: Pick<KuisSiswa, "status" | "dikerjakan" | "ikut">) {
  if (kuis.dikerjakan || URUTAN_BELUM_DIKERJAKAN[kuis.status] === undefined) return false;
  return kuis.status !== "ongoing" || kuis.ikut;
}

export function kuisBelumDikerjakan(items: KuisSiswaDiKelas[]) {
  return items
    .filter((item) => !item.kelas.isArchived && masihBisaDikerjakan(item))
    .sort((a, b) => (URUTAN_BELUM_DIKERJAKAN[a.status] ?? 0) - (URUTAN_BELUM_DIKERJAKAN[b.status] ?? 0));
}

function rataRata(values: number[]) {
  if (values.length === 0) return null;
  return Math.round((values.reduce((total, value) => total + value, 0) / values.length) * 10) / 10;
}

export function nilaiPerMapel(items: KuisSiswaDiKelas[]): NilaiMapel[] {
  const groups = new Map<string, { mapel: string; kuis: KuisSiswaDiKelas[] }>();
  for (const item of items) {
    if (item.status !== "selesai") continue;
    const mapel = item.kelas.mataPelajaran?.trim() || TANPA_MAPEL;
    const key = mapel.toLowerCase();
    const group = groups.get(key);
    if (group) group.kuis.push(item);
    else groups.set(key, { mapel, kuis: [item] });
  }

  return [...groups.values()]
    .map(({ mapel, kuis }) => ({
      mapel,
      rataRata: rataRata(kuis.flatMap((item) => (item.nilai === null ? [] : [item.nilai]))),
      kuis,
    }))
    .sort((a, b) => {
      if (a.mapel === TANPA_MAPEL) return 1;
      if (b.mapel === TANPA_MAPEL) return -1;
      return a.mapel.localeCompare(b.mapel, "id");
    });
}
