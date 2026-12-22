import "server-only";
import { createHash } from "crypto";
import { z } from "zod";
import type { SessionUser } from "@/lib/auth/auth-service";
import type { AiUsage } from "@/lib/ai/provider";
import { isActiveMember, type KelasRow } from "@/lib/kelas/access.server";
import { computeProfilKey } from "@/lib/kelas/profil-key.server";
import { EMPTY_PROFIL, profilInputSchema, type ProfilInput } from "@/lib/kelas/profil";
import { isUuid } from "@/lib/kelas/rules";
import { getActiveEntitlement } from "@/lib/subscription/entitlement.server";
import { getActiveSubscription, type ActiveSubscription } from "@/lib/subscription/plans";
import { getPeriodUsage } from "@/lib/subscription/quota.server";
import { supabaseServer } from "@/lib/supabase/server";
import { susunPenjelasan } from "./ai.server";
import {
  kontenPenjelasanSchema,
  topikSchema,
  type GambarPenjelasan,
  type MateriGuruResponse,
  type MateriRingkas,
  type MateriTopik,
  type Penjelasan,
} from "./konten";
import { cariGambar } from "./wikimedia.server";

const RINGKAS_COLUMNS = "materi_id, public_id, kelas_id, judul, topik, created_at, expires_at";

interface MateriRow {
  materi_id: number;
  public_id: string;
  kelas_id: number;
  judul: string;
  topik: unknown;
  created_at: string;
  expires_at: string;
}

const daftarTopik = z.array(topikSchema);

function bacaTopik(value: unknown): MateriTopik[] {
  const parsed = daftarTopik.safeParse(value);
  return parsed.success ? parsed.data : [];
}

function toRingkas(row: MateriRow): MateriRingkas {
  return {
    id: row.public_id,
    judul: row.judul,
    topik: bacaTopik(row.topik),
    dibuatPada: row.created_at,
    kedaluwarsaPada: row.expires_at,
  };
}

function gagal(context: string, error: unknown): never {
  console.error(`${context}:`, error && typeof error === "object" && "code" in error ? String(error.code) : "unknown");
  throw new Error(context);
}

export function hashTeks(teks: string) {
  return createHash("sha256").update(teks).digest("hex");
}

async function hapusKedaluwarsa(kelasId: number) {
  const { error } = await supabaseServer.from("materi").delete().eq("kelas_id", kelasId).lte("expires_at", new Date().toISOString());
  if (error) console.error("Hapus materi kedaluwarsa:", error.code);
}

export async function listMateriKelas(kelasId: number): Promise<MateriRingkas[]> {
  await hapusKedaluwarsa(kelasId);
  const { data, error } = await supabaseServer
    .from("materi")
    .select(RINGKAS_COLUMNS)
    .eq("kelas_id", kelasId)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  if (error) gagal("Gagal memuat materi kelas", error);
  return (data ?? []).map(toRingkas);
}

export function langgananGuru(user: SessionUser) {
  return getActiveSubscription({
    subscriptionStatus: user.subscription_status,
    expiredAt: user.expired_at,
    periodStartedAt: user.period_started_at,
  });
}

async function hitungPenjelasanPeriode(guruId: number, sejak: Date) {
  const { count, error } = await supabaseServer
    .from("pemakaian_penjelasan")
    .select("pemakaian_id", { count: "exact", head: true })
    .eq("guru_id", guruId)
    .gte("dibuat_at", sejak.toISOString());
  if (error) gagal("Gagal menghitung kuota penjelasan", error);
  return count ?? 0;
}

export async function materiGuru(user: SessionUser, kelasId: number): Promise<MateriGuruResponse> {
  const materi = await listMateriKelas(kelasId);
  const langganan = langgananGuru(user);
  if (!langganan) return { materi, kuota: null };
  const [generate, penjelasan] = await Promise.all([
    getPeriodUsage(user.user_id, langganan.periodStartedAt),
    hitungPenjelasanPeriode(user.user_id, langganan.periodStartedAt),
  ]);
  return {
    materi,
    kuota: {
      generate: { terpakai: generate.generations, batas: langganan.plan.generatePerPeriod },
      penjelasan: { terpakai: penjelasan, batas: langganan.plan.penjelasanPerPeriod },
    },
  };
}

interface SimpanMateriInput {
  guruId: number;
  kelas: KelasRow;
  judul: string;
  namaFile: string;
  ukuran: number;
  teks: string;
  topik: MateriTopik[];
  usage: AiUsage;
}

export type HasilSimpanMateri = "disimpan" | "tidak_ditemukan";

export async function simpanMateri(input: SimpanMateriInput): Promise<HasilSimpanMateri> {
  const { data, error } = await supabaseServer.rpc("simpan_materi", {
    p_guru_id: input.guruId,
    p_kelas_id: input.kelas.kelas_id,
    p_judul: input.judul,
    p_nama_file: input.namaFile.slice(0, 255),
    p_ukuran_bytes: input.ukuran,
    p_teks: input.teks,
    p_teks_hash: hashTeks(input.teks),
    p_topik: input.topik,
    p_model: input.usage.model,
    p_tokens_in: input.usage.promptTokens,
    p_tokens_out: input.usage.completionTokens,
    p_period_start: new Date().toISOString(),
    p_batas: null,
  });
  const row = Array.isArray(data) ? data[0] : null;
  if (error || !row) gagal("Gagal menyimpan materi", error);
  return row.hasil as HasilSimpanMateri;
}

export async function hapusMateri(guruId: number, kelasId: number, publicId: string) {
  if (!isUuid(publicId)) return false;
  const { data, error } = await supabaseServer
    .from("materi")
    .delete()
    .eq("public_id", publicId)
    .eq("kelas_id", kelasId)
    .eq("guru_id", guruId)
    .select("materi_id");
  if (error) gagal("Gagal menghapus materi", error);
  return (data ?? []).length > 0;
}

interface MateriSiswaRow extends MateriRow {
  guru_id: number;
  teks_bersih: string;
  kelas: { public_id: string; nama: string } | null;
}

export async function materiUntukSiswa(siswaId: number, publicId: string) {
  if (!isUuid(publicId)) return null;
  const { data, error } = await supabaseServer
    .from("materi")
    .select(`${RINGKAS_COLUMNS}, guru_id, teks_bersih, kelas(public_id, nama)`)
    .eq("public_id", publicId)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error) gagal("Gagal memuat materi", error);
  const row = data as unknown as MateriSiswaRow | null;
  if (!row?.kelas || !(await isActiveMember(row.kelas_id, siswaId))) return null;
  return row;
}

export type MateriSiswa = NonNullable<Awaited<ReturnType<typeof materiUntukSiswa>>>;

export function ringkasMateriSiswa(row: MateriSiswa) {
  return {
    materi: toRingkas(row),
    kelas: { id: row.kelas?.public_id ?? "", nama: row.kelas?.nama ?? "" },
  };
}

async function profilSiswa(siswaId: number): Promise<ProfilInput> {
  const { data, error } = await supabaseServer
    .from("profil_belajar")
    .select("hobi, mapel_favorit, tentang_diri, tingkat_bacaan")
    .eq("siswa_id", siswaId)
    .maybeSingle();
  if (error) gagal("Gagal memuat profil belajar", error);
  if (!data) return EMPTY_PROFIL;
  const parsed = profilInputSchema.safeParse({ ...data, tentang_diri: data.tentang_diri ?? "" });
  return parsed.success ? parsed.data : EMPTY_PROFIL;
}

const PENJELASAN_COLUMNS =
  "penjelasan_id, topik, konten, created_at, gambar_referensi(gambar_url, sumber_url, judul_sumber, penulis, lisensi, keterangan, lebar, tinggi)";

interface PenjelasanRow {
  penjelasan_id: number;
  topik: string;
  konten: unknown;
  created_at: string;
  gambar_referensi: {
    gambar_url: string;
    sumber_url: string;
    judul_sumber: string;
    penulis: string;
    lisensi: string;
    keterangan: string;
    lebar: number;
    tinggi: number;
  }[];
}

function toPenjelasan(row: PenjelasanRow): Penjelasan | null {
  const konten = kontenPenjelasanSchema.safeParse(row.konten);
  if (!konten.success) return null;
  return {
    topik: row.topik,
    konten: konten.data,
    gambar: row.gambar_referensi.map((g) => ({
      url: g.gambar_url,
      sumberUrl: g.sumber_url,
      judulSumber: g.judul_sumber,
      penulis: g.penulis,
      lisensi: g.lisensi,
      keterangan: g.keterangan,
      lebar: g.lebar,
      tinggi: g.tinggi,
    })),
    dibuatPada: row.created_at,
    mirip: false,
  };
}

async function cariPenjelasan(materiId: number, topik: string, profilKey: string) {
  const { data, error } = await supabaseServer
    .from("penjelasan_personal")
    .select(PENJELASAN_COLUMNS)
    .eq("materi_id", materiId)
    .eq("topik", topik)
    .eq("profil_key", profilKey)
    .maybeSingle();
  if (error) gagal("Gagal memuat penjelasan", error);
  return data as unknown as PenjelasanRow | null;
}

async function catatPembaca(siswaId: number, penjelasanId: number, kelasId: number) {
  const { error } = await supabaseServer
    .from("siswa_penjelasan")
    .upsert({ siswa_id: siswaId, penjelasan_id: penjelasanId, kelas_id: kelasId }, { onConflict: "siswa_id,penjelasan_id", ignoreDuplicates: true });
  if (error) console.error("Catat pembaca penjelasan:", error.code);
}

async function simpanGambar(penjelasanId: number, gambar: GambarPenjelasan[]) {
  if (gambar.length === 0) return;
  const { error } = await supabaseServer.from("gambar_referensi").insert(
    gambar.map((g) => ({
      penjelasan_id: penjelasanId,
      gambar_url: g.url,
      sumber_url: g.sumberUrl,
      judul_sumber: g.judulSumber,
      penulis: g.penulis,
      lisensi: g.lisensi,
      keterangan: g.keterangan,
      lebar: g.lebar,
      tinggi: g.tinggi,
    })),
  );
  if (error) console.error("Simpan gambar referensi:", error.code);
}

export class PenjelasanTerkunciError extends Error {}

const BATAS_KANDIDAT_MIRIP = 200;

interface KandidatMirip extends PenjelasanRow {
  tingkat_bacaan: string | null;
  hobi: string[] | null;
}

function skorKemiripan(kandidat: KandidatMirip, profil: ProfilInput) {
  const hobiSiswa = new Set(profil.hobi.map((item) => item.toLowerCase()));
  const sama = (kandidat.hobi ?? []).filter((item) => hobiSiswa.has(item.toLowerCase())).length;
  return (kandidat.tingkat_bacaan === profil.tingkat_bacaan ? 10 : 0) + sama;
}

async function penjelasanTermirip(materiId: number, topik: string, profil: ProfilInput) {
  const { data, error } = await supabaseServer
    .from("penjelasan_personal")
    .select(`${PENJELASAN_COLUMNS}, tingkat_bacaan, hobi`)
    .eq("materi_id", materiId)
    .eq("topik", topik)
    .order("created_at", { ascending: false })
    .limit(BATAS_KANDIDAT_MIRIP);
  if (error) gagal("Gagal memuat penjelasan serupa", error);

  let terbaik: { row: KandidatMirip; penjelasan: Penjelasan; skor: number } | null = null;
  for (const row of (data ?? []) as unknown as KandidatMirip[]) {
    const penjelasan = toPenjelasan(row);
    if (!penjelasan) continue;
    const skor = skorKemiripan(row, profil);
    if (!terbaik || skor > terbaik.skor) terbaik = { row, penjelasan, skor };
  }
  return terbaik;
}

async function langgananPemilik(guruId: number) {
  const entitlement = await getActiveEntitlement(guruId);
  return entitlement
    ? getActiveSubscription({
        subscriptionStatus: entitlement.subscriptionStatus,
        expiredAt: entitlement.expiredAt,
        periodStartedAt: entitlement.periodStartedAt,
      })
    : null;
}

interface IzinPenjelasan {
  boleh: boolean;
  pemakaianId: number | null;
}

async function pesanJatahPenjelasan(guruId: number, langganan: ActiveSubscription): Promise<IzinPenjelasan> {
  const batas = langganan.plan.penjelasanPerPeriod;
  if (batas === null) return { boleh: true, pemakaianId: null };
  const { data, error } = await supabaseServer.rpc("reserve_penjelasan", {
    p_guru_id: guruId,
    p_period_start: langganan.periodStartedAt.toISOString(),
    p_batas: batas,
  });
  const row = Array.isArray(data) ? data[0] : null;
  if (error || !row) gagal("Gagal memeriksa kuota penjelasan", error);
  return { boleh: Boolean(row.allowed), pemakaianId: row.pemakaian_id ?? null };
}

async function catatPemakaianLebih(guruId: number) {
  const { data, error } = await supabaseServer.from("pemakaian_penjelasan").insert({ guru_id: guruId }).select("pemakaian_id").single();
  if (error) gagal("Gagal mencatat pemakaian penjelasan", error);
  return data.pemakaian_id as number;
}

async function batalkanPemakaian(pemakaianId: number | null) {
  if (pemakaianId === null) return;
  const { error } = await supabaseServer.from("pemakaian_penjelasan").delete().eq("pemakaian_id", pemakaianId);
  if (error) console.error("Batalkan pemakaian penjelasan:", error.code);
}

async function hapusPenjelasanRusak(penjelasanId: number) {
  const { error } = await supabaseServer.from("penjelasan_personal").delete().eq("penjelasan_id", penjelasanId);
  if (error) gagal("Gagal mengganti penjelasan lama", error);
}

export async function penjelasanTersimpan(siswaId: number, materi: MateriSiswa, topik: MateriTopik) {
  const profilKey = computeProfilKey(await profilSiswa(siswaId));
  const row = await cariPenjelasan(materi.materi_id, topik.judul, profilKey);
  if (!row) return null;
  await catatPembaca(siswaId, row.penjelasan_id, materi.kelas_id);
  return toPenjelasan(row);
}

export async function buatPenjelasan(siswaId: number, materi: MateriSiswa, topik: MateriTopik): Promise<Penjelasan> {
  const profil = await profilSiswa(siswaId);
  const profilKey = computeProfilKey(profil);
  const ada = await cariPenjelasan(materi.materi_id, topik.judul, profilKey);
  const siap = ada && toPenjelasan(ada);
  if (ada && siap) {
    await catatPembaca(siswaId, ada.penjelasan_id, materi.kelas_id);
    return siap;
  }

  const langganan = await langgananPemilik(materi.guru_id);
  const izin = langganan ? await pesanJatahPenjelasan(materi.guru_id, langganan) : { boleh: false, pemakaianId: null };
  let pemakaianId = izin.pemakaianId;
  if (!izin.boleh) {
    const mirip = await penjelasanTermirip(materi.materi_id, topik.judul, profil);
    if (mirip) {
      await catatPembaca(siswaId, mirip.row.penjelasan_id, materi.kelas_id);
      return { ...mirip.penjelasan, mirip: true };
    }
    if (!langganan) throw new PenjelasanTerkunciError("Penjelasan baru belum bisa dibuat karena paket guru sedang tidak aktif.");
    pemakaianId = await catatPemakaianLebih(materi.guru_id);
  }

  if (ada) await hapusPenjelasanRusak(ada.penjelasan_id);

  let hasilAi: Awaited<ReturnType<typeof susunPenjelasan>>;
  try {
    hasilAi = await susunPenjelasan({ judulMateri: materi.judul, teks: materi.teks_bersih, topik, profil });
  } catch (error) {
    await batalkanPemakaian(pemakaianId);
    throw error;
  }
  const { hasil, usage } = hasilAi;
  const { gambar: usulanGambar, ...konten } = hasil;

  const { data: inserted, error } = await supabaseServer
    .from("penjelasan_personal")
    .upsert(
      {
        materi_id: materi.materi_id,
        topik: topik.judul,
        profil_key: profilKey,
        tingkat_bacaan: profil.tingkat_bacaan,
        hobi: profil.hobi,
        konten,
        model: usage.model,
        tokens_in: usage.promptTokens,
        tokens_out: usage.completionTokens,
      },
      { onConflict: "materi_id,topik,profil_key", ignoreDuplicates: true },
    )
    .select("penjelasan_id");
  if (error) gagal("Gagal menyimpan penjelasan", error);

  const barisBaru = inserted?.[0];
  if (!barisBaru) await batalkanPemakaian(pemakaianId);
  if (barisBaru) {
    const ditemukan = await Promise.all(usulanGambar.map((g) => cariGambar(g.kata_kunci, g.keterangan)));
    const unik = new Map<string, GambarPenjelasan>();
    for (const g of ditemukan) if (g && !unik.has(g.url)) unik.set(g.url, g);
    await simpanGambar(barisBaru.penjelasan_id, [...unik.values()]);
  }

  const tersimpan = await cariPenjelasan(materi.materi_id, topik.judul, profilKey);
  const penjelasan = tersimpan && toPenjelasan(tersimpan);
  if (!tersimpan || !penjelasan) gagal("Penjelasan tidak ditemukan setelah disimpan", null);
  await catatPembaca(siswaId, tersimpan.penjelasan_id, materi.kelas_id);
  return penjelasan;
}
