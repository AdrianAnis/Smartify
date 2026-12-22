import "server-only";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { supabaseServer } from "@/lib/supabase/server";
import { FOTO_PROFIL_PATH, bacaFotoInternal } from "./foto";

const BUCKET = "foto-profil";
const UKURAN_FOTO = 512;
const STATUS_TERHUBUNG = ["aktif", "menunggu"];

export class FotoTidakValidError extends Error {}

function pathFoto(ownerId: string, file: string) {
  return `${ownerId}/${file}.webp`;
}

export async function prosesFoto(input: Buffer): Promise<Buffer> {
  try {
    const gambar = sharp(input, { failOn: "error", limitInputPixels: 40_000_000 });
    const meta = await gambar.metadata();
    if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format)) throw new FotoTidakValidError();
    return await gambar
      .rotate()
      .resize(UKURAN_FOTO, UKURAN_FOTO, { fit: "cover", position: sharp.strategy.attention })
      .webp({ quality: 82 })
      .toBuffer();
  } catch (error) {
    if (error instanceof FotoTidakValidError) throw error;
    throw new FotoTidakValidError();
  }
}

async function fotoSekarang(userId: number) {
  const { data, error } = await supabaseServer.from("users").select("avatar_url").eq("user_id", userId).single();
  if (error) throw error;
  return (data as { avatar_url: string | null }).avatar_url;
}

async function hapusObjekLama(userId: number, url: string | null) {
  const lama = bacaFotoInternal(url);
  if (!lama || lama.ownerId !== String(userId)) return;
  const { error } = await supabaseServer.storage.from(BUCKET).remove([pathFoto(lama.ownerId, lama.file)]);
  if (error) console.error("Hapus foto lama gagal:", error.name);
}

export async function simpanFoto(userId: number, input: Buffer): Promise<string> {
  const hasil = await prosesFoto(input);
  const lama = await fotoSekarang(userId);
  const file = randomBytes(16).toString("hex");
  const bucket = supabaseServer.storage.from(BUCKET);
  const { error: uploadError } = await bucket.upload(pathFoto(String(userId), file), hasil, { contentType: "image/webp" });
  if (uploadError) throw uploadError;

  const url = `${FOTO_PROFIL_PATH}/${userId}/${file}`;
  const { error } = await supabaseServer.from("users").update({ avatar_url: url }).eq("user_id", userId);
  if (error) {
    await bucket.remove([pathFoto(String(userId), file)]);
    throw error;
  }
  await hapusObjekLama(userId, lama);
  return url;
}

export async function hapusFoto(userId: number) {
  const lama = await fotoSekarang(userId);
  const { error } = await supabaseServer.from("users").update({ avatar_url: null }).eq("user_id", userId);
  if (error) throw error;
  await hapusObjekLama(userId, lama);
}

async function siswaDiKelasGuru(siswaId: number, guruId: number) {
  const { data, error } = await supabaseServer
    .from("kelas_anggota")
    .select("kelas_id, kelas!inner(guru_id)")
    .eq("siswa_id", siswaId)
    .eq("kelas.guru_id", guruId)
    .in("status", STATUS_TERHUBUNG)
    .limit(1);
  if (error) throw error;
  return (data ?? []).length > 0;
}

export async function bolehLihatFoto(viewerId: number, ownerId: number) {
  if (viewerId === ownerId) return true;
  const [ownerSiswa, viewerSiswa] = await Promise.all([siswaDiKelasGuru(ownerId, viewerId), siswaDiKelasGuru(viewerId, ownerId)]);
  return ownerSiswa || viewerSiswa;
}

export async function unduhFoto(ownerId: string, file: string): Promise<Buffer | null> {
  const { data, error } = await supabaseServer.storage.from(BUCKET).download(pathFoto(ownerId, file));
  if (error || !data) return null;
  return Buffer.from(await data.arrayBuffer());
}
