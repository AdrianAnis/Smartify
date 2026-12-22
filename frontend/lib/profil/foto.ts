export const FOTO_PROFIL_PATH = "/api/foto-profil";
export const MAX_FOTO_BYTES = 5 * 1024 * 1024;
export const TIPE_FOTO = ["image/jpeg", "image/png", "image/webp"] as const;

const FOTO_INTERNAL = /^\/api\/foto-profil\/(\d{1,18})\/([a-f0-9]{32})$/;
const HOST_GOOGLE = /^https:\/\/lh\d\.googleusercontent\.com\//;

export function bacaFotoInternal(url: string | null | undefined): { ownerId: string; file: string } | null {
  const match = url ? FOTO_INTERNAL.exec(url) : null;
  return match ? { ownerId: match[1], file: match[2] } : null;
}

export function fotoTampil(url: string | null | undefined): string | null {
  if (!url) return null;
  return bacaFotoInternal(url) || HOST_GOOGLE.test(url) ? url : null;
}

export function cekFileFoto(file: { size: number; type: string }): string | null {
  if (!(TIPE_FOTO as readonly string[]).includes(file.type)) return "Pilih foto berformat JPG, PNG, atau WebP.";
  if (file.size > MAX_FOTO_BYTES) return "Ukuran foto paling besar 5 MB.";
  if (file.size === 0) return "File foto kosong. Pilih foto lain.";
  return null;
}
