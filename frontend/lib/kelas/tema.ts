export const MOTIF_KELAS = ["angka", "atom", "molekul", "heliks", "huruf", "tiang", "globe", "grafik", "nada", "lintasan", "kode", "pola"] as const;
export type MotifKelas = (typeof MOTIF_KELAS)[number];

export const MOTIF_LABEL: Record<MotifKelas, string> = {
  angka: "Rumus",
  atom: "Atom",
  molekul: "Molekul",
  heliks: "DNA",
  huruf: "Huruf",
  tiang: "Gedung",
  globe: "Bola dunia",
  grafik: "Grafik",
  nada: "Not musik",
  lintasan: "Lintasan",
  kode: "Kode",
  pola: "Pola",
};

export const WARNA_KELAS = {
  biru: "#1D5FBF",
  hijau: "#1E7B4F",
  nila: "#4A3FA8",
  bata: "#B23A2E",
  jingga: "#A65200",
  teal: "#0E7480",
  magenta: "#A3306B",
  slate: "#3F5368",
  coklat: "#7A5230",
} as const;
export type WarnaKelas = keyof typeof WARNA_KELAS;
export const NAMA_WARNA = Object.keys(WARNA_KELAS) as WarnaKelas[];

export const WARNA_LABEL: Record<WarnaKelas, string> = {
  biru: "Biru",
  hijau: "Hijau",
  nila: "Nila",
  bata: "Merah bata",
  jingga: "Jingga",
  teal: "Toska",
  magenta: "Magenta",
  slate: "Abu kebiruan",
  coklat: "Cokelat",
};

export const WARNA_ARSIP = "#5B6B7A";

export interface PilihanTema {
  warna: WarnaKelas | null;
  motif: MotifKelas | null;
}

export interface TemaKelas {
  warna: string;
  motif: MotifKelas;
}

const ATURAN: { kata: RegExp; warna: WarnaKelas; motif: MotifKelas }[] = [
  { kata: /matematika|\bmtk\b|statistik/, warna: "biru", motif: "angka" },
  { kata: /fisika/, warna: "nila", motif: "atom" },
  { kata: /kimia/, warna: "teal", motif: "molekul" },
  { kata: /biologi|\bipa\b|sains/, warna: "hijau", motif: "heliks" },
  { kata: /bahasa|sastra|inggris|english/, warna: "magenta", motif: "huruf" },
  { kata: /sejarah|pkn|pancasila|kewarganegaraan|sosiologi/, warna: "bata", motif: "tiang" },
  { kata: /geografi|\bips\b/, warna: "jingga", motif: "globe" },
  { kata: /ekonomi|akuntansi/, warna: "coklat", motif: "grafik" },
  { kata: /seni|musik|budaya/, warna: "nila", motif: "nada" },
  { kata: /olahraga|pjok|penjas|jasmani/, warna: "hijau", motif: "lintasan" },
  { kata: /informatika|\btik\b|komputer|koding|pemrograman/, warna: "slate", motif: "kode" },
];

function hashTeks(value: string) {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash;
}

export function temaOtomatis(kelas: { id: string; mataPelajaran: string | null }): { warna: WarnaKelas; motif: MotifKelas } {
  const mapel = kelas.mataPelajaran?.toLowerCase() ?? "";
  const cocok = mapel ? ATURAN.find((aturan) => aturan.kata.test(mapel)) : undefined;
  return cocok ?? { warna: NAMA_WARNA[hashTeks(kelas.id) % NAMA_WARNA.length], motif: "pola" };
}

export function temaKelas(kelas: { id: string; mataPelajaran: string | null; isArchived: boolean; tema?: PilihanTema }): TemaKelas {
  const otomatis = temaOtomatis(kelas);
  const motif = kelas.tema?.motif ?? otomatis.motif;
  if (kelas.isArchived) return { warna: WARNA_ARSIP, motif };
  return { warna: WARNA_KELAS[kelas.tema?.warna ?? otomatis.warna], motif };
}

export function bacaPilihanTema(warna: unknown, motif: unknown): PilihanTema {
  return {
    warna: typeof warna === "string" && warna in WARNA_KELAS ? (warna as WarnaKelas) : null,
    motif: typeof motif === "string" && (MOTIF_KELAS as readonly string[]).includes(motif) ? (motif as MotifKelas) : null,
  };
}
