import { z } from "zod";

export const TINGKAT_BACAAN = ["dasar", "menengah", "lanjut"] as const;
export const MAX_HOBI = 5;
export const MAX_MAPEL_FAVORIT = 3;
export const MAX_PILIHAN_LENGTH = 40;
export const MAX_TENTANG_DIRI = 300;

export type TingkatBacaan = (typeof TINGKAT_BACAAN)[number];

export const TINGKAT_BACAAN_LABELS: Record<TingkatBacaan, { title: string; description: string }> = {
  dasar: { title: "Dasar", description: "Kalimat pendek dan istilah dijelaskan satu per satu." },
  menengah: { title: "Menengah", description: "Bahasa buku pelajaran pada umumnya." },
  lanjut: { title: "Lanjut", description: "Penjelasan padat dengan istilah teknis." },
};

export const SARAN_HOBI = [
  "Sepak bola",
  "Basket",
  "Bulu tangkis",
  "Voli",
  "Musik",
  "Bernyanyi",
  "Menggambar",
  "Membaca",
  "Menulis",
  "Memasak",
  "Main game",
  "Menonton film",
  "Fotografi",
  "Menari",
  "Coding",
  "Otomotif",
] as const;

export const SARAN_MAPEL = [
  "Matematika",
  "Fisika",
  "Kimia",
  "Biologi",
  "Bahasa Indonesia",
  "Bahasa Inggris",
  "Sejarah",
  "Geografi",
  "Ekonomi",
  "Sosiologi",
  "Informatika",
  "Seni Budaya",
  "PJOK",
  "Pendidikan Pancasila",
  "Pendidikan Agama",
] as const;

export function cleanPilihan(value: string) {
  return value.trim().replace(/\s+/g, " ").slice(0, MAX_PILIHAN_LENGTH);
}

export function samePilihan(a: string, b: string) {
  return a.toLowerCase() === b.toLowerCase();
}

function normalizePilihan(values: string[]) {
  const result: string[] = [];
  for (const value of values) {
    const cleaned = cleanPilihan(value);
    if (cleaned && !result.some((item) => samePilihan(item, cleaned))) result.push(cleaned);
  }
  return result;
}

function pilihanSchema(max: number, label: string) {
  return z
    .array(z.string().max(MAX_PILIHAN_LENGTH, { error: `Setiap ${label} maksimal ${MAX_PILIHAN_LENGTH} karakter.` }))
    .max(max, { error: `Pilih paling banyak ${max} ${label}.` })
    .default([])
    .transform(normalizePilihan);
}

export const profilInputSchema = z
  .object({
    hobi: pilihanSchema(MAX_HOBI, "hobi"),
    mapel_favorit: pilihanSchema(MAX_MAPEL_FAVORIT, "pelajaran favorit"),
    tentang_diri: z
      .string()
      .trim()
      .max(MAX_TENTANG_DIRI, { error: `Cerita tentang Anda maksimal ${MAX_TENTANG_DIRI} karakter.` })
      .default(""),
    tingkat_bacaan: z.enum(TINGKAT_BACAAN, { error: "Pilih gaya bahasa penjelasan." }).default("menengah"),
  })
  .strict();

export type ProfilInput = z.output<typeof profilInputSchema>;

export const EMPTY_PROFIL: ProfilInput = {
  hobi: [],
  mapel_favorit: [],
  tentang_diri: "",
  tingkat_bacaan: "menengah",
};

function sortedLower(values: string[]) {
  return [...new Set(values.map((item) => item.trim().toLowerCase()).filter(Boolean))].sort();
}

export function profilKeySource(profil: ProfilInput) {
  return JSON.stringify({
    v: 2,
    tingkat_bacaan: profil.tingkat_bacaan,
    hobi: sortedLower(profil.hobi),
    mapel_favorit: sortedLower(profil.mapel_favorit),
    tentang_diri: profil.tentang_diri.trim().toLowerCase().replace(/\s+/g, " "),
  });
}
