import "server-only";
import { publishQuizRealtimeEventForQuiz } from "@/lib/classroom/realtime";
import { supabaseServer } from "@/lib/supabase/server";
import { KELAS_COLUMNS, type KelasRow } from "./access.server";
import { KODE_GABUNG_ATTEMPTS, generateKodeGabung } from "./kode.server";
import { buildRekap, type RekapMember, type RekapQuiz, type RekapViewRow } from "./rekap";
import { latestTimestamp, type KelasInput } from "./rules";
import { fotoTampil } from "@/lib/profil/foto";
import { bacaPilihanTema } from "./tema";
import type { AnggotaKelas, KelasSummary, PermintaanGabung, KuisKelas, KuisKelasResponse, RekapResponse, StatusAnggota, StatusKuis } from "./types";

const KUIS_COLUMNS = "kuis_id, kelas_id, public_id, judul, status, total_soal, durasi_menit, kkm";

export interface KuisRow {
  kuis_id: number;
  kelas_id: number | null;
  public_id: string;
  judul: string;
  status: StatusKuis;
  total_soal: number;
  durasi_menit: number;
  kkm: number;
}

interface KelasStats {
  siswa: number;
  kuis: number;
  permintaan: number;
  aktivitas: string[];
}

type StatsMap = Map<number, KelasStats>;

function statsOf(map: StatsMap, kelasId: number) {
  const current = map.get(kelasId) ?? { siswa: 0, kuis: 0, permintaan: 0, aktivitas: [] };
  map.set(kelasId, current);
  return current;
}

export function toKelasSummary(row: KelasRow, stats: KelasStats | undefined): KelasSummary {
  return {
    id: row.public_id,
    tema: bacaPilihanTema(row.tema_warna, row.tema_motif),
    nama: row.nama,
    jenjang: row.jenjang,
    mataPelajaran: row.mata_pelajaran,
    tahunAjaran: row.tahun_ajaran,
    kode: row.kode_gabung,
    maxSiswa: row.max_siswa,
    isArchived: row.is_archived,
    jumlahSiswa: stats?.siswa ?? 0,
    jumlahKuis: stats?.kuis ?? 0,
    jumlahPermintaan: stats?.permintaan ?? 0,
    aktivitasTerakhir: latestTimestamp([row.created_at, row.updated_at, ...(stats?.aktivitas ?? [])]) ?? row.created_at,
  };
}

export function toKuisKelas(row: KuisRow): KuisKelas {
  return {
    id: row.public_id,
    judul: row.judul,
    status: row.status,
    totalSoal: row.total_soal,
    durasiMenit: row.durasi_menit,
  };
}

async function statsFor(kelasIds: number[]): Promise<StatsMap> {
  const map: StatsMap = new Map();
  if (kelasIds.length === 0) return map;
  const [anggota, kuis] = await Promise.all([
    supabaseServer.from("kelas_anggota").select("kelas_id, status, updated_at").in("kelas_id", kelasIds),
    supabaseServer.from("kuis").select("kelas_id, updated_at").in("kelas_id", kelasIds),
  ]);
  if (anggota.error || kuis.error) throw anggota.error ?? kuis.error;
  for (const row of (anggota.data ?? []) as { kelas_id: number; status: string; updated_at: string }[]) {
    const stats = statsOf(map, row.kelas_id);
    if (row.status === "aktif") stats.siswa += 1;
    if (row.status === "menunggu") stats.permintaan += 1;
    stats.aktivitas.push(row.updated_at);
  }
  for (const row of (kuis.data ?? []) as { kelas_id: number; updated_at: string }[]) {
    const stats = statsOf(map, row.kelas_id);
    stats.kuis += 1;
    stats.aktivitas.push(row.updated_at);
  }
  return map;
}

export async function listKelasForGuru(guruId: number): Promise<KelasSummary[]> {
  const { data, error } = await supabaseServer
    .from("kelas")
    .select(KELAS_COLUMNS)
    .eq("guru_id", guruId)
    .order("is_archived", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as KelasRow[];
  const stats = await statsFor(rows.map((row) => row.kelas_id));
  return rows.map((row) => toKelasSummary(row, stats.get(row.kelas_id)));
}

export async function summarizeKelas(row: KelasRow): Promise<KelasSummary> {
  const stats = await statsFor([row.kelas_id]);
  return toKelasSummary(row, stats.get(row.kelas_id));
}

export type BuatKelasResult =
  | { ok: true; publicId: string }
  | { ok: false; reason: "batas_tercapai" | "bukan_guru" | "kode_bentrok" };

export async function buatKelas(guruId: number, input: KelasInput, batasKelas: number | null): Promise<BuatKelasResult> {
  for (let attempt = 0; attempt < KODE_GABUNG_ATTEMPTS; attempt += 1) {
    const { data, error } = await supabaseServer.rpc("buat_kelas", {
      p_guru_id: guruId,
      p_nama: input.nama,
      p_jenjang: input.jenjang,
      p_mata_pelajaran: input.mata_pelajaran,
      p_tahun_ajaran: input.tahun_ajaran,
      p_kode_gabung: generateKodeGabung(),
      p_max_siswa: input.max_siswa,
      p_batas_kelas: batasKelas,
    });
    if (error) throw error;
    const row = Array.isArray(data) ? (data[0] as { hasil: string; kelas_public_id: string | null } | undefined) : undefined;
    if (!row) throw new Error("buat_kelas tidak mengembalikan hasil");
    if (row.hasil === "dibuat" && row.kelas_public_id) return { ok: true, publicId: row.kelas_public_id };
    if (row.hasil === "batas_tercapai" || row.hasil === "bukan_guru") return { ok: false, reason: row.hasil };
  }
  return { ok: false, reason: "kode_bentrok" };
}

export type AturKapasitasResult = { ok: true } | { ok: false; reason: "tidak_ditemukan" | "di_bawah_anggota"; jumlahAktif: number };

export async function aturKapasitas(guruId: number, kelasId: number, maxSiswa: number): Promise<AturKapasitasResult> {
  const { data, error } = await supabaseServer.rpc("atur_kapasitas_kelas", {
    p_guru_id: guruId,
    p_kelas_id: kelasId,
    p_max_siswa: maxSiswa,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? (data[0] as { hasil: string; jumlah_aktif: number } | undefined) : undefined;
  if (!row) throw new Error("atur_kapasitas_kelas tidak mengembalikan hasil");
  if (row.hasil === "diubah") return { ok: true };
  return { ok: false, reason: row.hasil === "di_bawah_anggota" ? "di_bawah_anggota" : "tidak_ditemukan", jumlahAktif: row.jumlah_aktif };
}

export async function gantiKodeGabung(kelasId: number): Promise<string | null> {
  for (let attempt = 0; attempt < KODE_GABUNG_ATTEMPTS; attempt += 1) {
    const kode = generateKodeGabung();
    const { error } = await supabaseServer.from("kelas").update({ kode_gabung: kode }).eq("kelas_id", kelasId);
    if (!error) return kode;
    if (error.code !== "23505") throw error;
  }
  return null;
}

export async function listAnggota(kelasId: number): Promise<AnggotaKelas[]> {
  const { data, error } = await supabaseServer
    .from("kelas_anggota")
    .select("siswa_id, status, joined_at, users(nama, avatar_url)")
    .eq("kelas_id", kelasId)
    .in("status", ["aktif", "keluar", "dikeluarkan"])
    .order("joined_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => {
    const user = row.users as unknown as { nama: string; avatar_url: string | null } | null;
    return {
      siswaId: String(row.siswa_id),
      nama: user?.nama ?? "Siswa",
      foto: row.status === "aktif" ? fotoTampil(user?.avatar_url) : null,
      status: row.status as StatusAnggota,
      joinedAt: row.joined_at as string,
    };
  });
}

export async function listPermintaan(kelas: KelasRow): Promise<PermintaanGabung[]> {
  const { data, error } = await supabaseServer
    .from("kelas_anggota")
    .select("siswa_id, updated_at, users(nama, email, created_at)")
    .eq("kelas_id", kelas.kelas_id)
    .eq("status", "menunggu")
    .order("updated_at", { ascending: true })
    .limit(100);
  if (error) throw error;
  const rows = (data ?? []) as unknown as { siswa_id: number; updated_at: string; users: { nama: string; email: string; created_at: string } | null }[];
  if (rows.length === 0) return [];

  const kelasLain = new Map<number, string[]>();
  const { data: lain, error: lainError } = await supabaseServer
    .from("kelas_anggota")
    .select("siswa_id, kelas!inner(nama, guru_id)")
    .in("siswa_id", rows.map((row) => row.siswa_id))
    .eq("status", "aktif")
    .eq("kelas.guru_id", kelas.guru_id)
    .neq("kelas_id", kelas.kelas_id);
  if (lainError) throw lainError;
  for (const row of (lain ?? []) as unknown as { siswa_id: number; kelas: { nama: string } }[]) {
    kelasLain.set(row.siswa_id, [...(kelasLain.get(row.siswa_id) ?? []), row.kelas.nama]);
  }

  return rows.map((row) => ({
    siswaId: String(row.siswa_id),
    nama: row.users?.nama ?? "Siswa",
    email: row.users?.email ?? "",
    akunDibuat: row.users?.created_at ?? row.updated_at,
    dimintaPada: row.updated_at,
    kelasLain: kelasLain.get(row.siswa_id) ?? [],
  }));
}

export async function lepasDariKuisBerjalan(kelasId: number, siswaId: number) {
  const { data: kuis, error } = await supabaseServer
    .from("kuis")
    .select("kuis_id")
    .eq("kelas_id", kelasId)
    .in("status", ["waiting", "ongoing"]);
  if (error) throw error;
  const kuisIds = (kuis ?? []).map((row) => row.kuis_id as number);
  if (kuisIds.length === 0) return;
  const { data, error: deleteError } = await supabaseServer
    .from("peserta_kuis")
    .delete()
    .eq("siswa_id", siswaId)
    .in("kuis_id", kuisIds)
    .neq("status", "selesai")
    .select("kuis_id");
  if (deleteError) throw deleteError;
  const terdampak = [...new Set((data ?? []).map((row) => row.kuis_id as number))];
  await Promise.all(terdampak.map((kuisId) => publishQuizRealtimeEventForQuiz(kuisId, "participant_changed")));
}

export async function listKuisKelas(kelasIds: number[]): Promise<KuisRow[]> {
  if (kelasIds.length === 0) return [];
  const { data, error } = await supabaseServer
    .from("kuis")
    .select(KUIS_COLUMNS)
    .in("kelas_id", kelasIds)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as KuisRow[];
}

export async function kuisKelasForGuru(guruId: number, kelasId: number): Promise<KuisKelasResponse> {
  const [terpasang, tersedia] = await Promise.all([
    listKuisKelas([kelasId]),
    supabaseServer
      .from("kuis")
      .select(KUIS_COLUMNS)
      .eq("guru_id", guruId)
      .is("kelas_id", null)
      .is("parent_kuis_id", null)
      .eq("mode_jawaban", "digital")
      .in("status", ["draft", "published"])
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  if (tersedia.error) throw tersedia.error;
  return {
    terpasang: terpasang.map(toKuisKelas),
    tersedia: ((tersedia.data ?? []) as KuisRow[]).map(toKuisKelas),
  };
}

export async function loadRekap(kelasId: number): Promise<RekapResponse> {
  const [anggota, kuis, rows] = await Promise.all([
    listAnggota(kelasId),
    supabaseServer
      .from("kuis")
      .select("kuis_id, public_id, judul, kkm")
      .eq("kelas_id", kelasId)
      .eq("status", "selesai")
      .order("waktu_mulai_sesi", { ascending: true, nullsFirst: true }),
    supabaseServer
      .from("rekap_kelas")
      .select("siswa_id, kuis_id, score, status_kelulusan")
      .eq("kelas_id", kelasId),
  ]);
  if (kuis.error || rows.error) throw kuis.error ?? rows.error;

  const members: RekapMember[] = anggota.map((item) => ({ siswaId: Number(item.siswaId), nama: item.nama, status: item.status }));
  const quizzes: RekapQuiz[] = ((kuis.data ?? []) as { kuis_id: number; public_id: string; judul: string; kkm: number }[]).map((row) => ({
    kuisId: row.kuis_id,
    id: row.public_id,
    judul: row.judul,
    kkm: row.kkm,
  }));
  return buildRekap(members, quizzes, (rows.data ?? []) as RekapViewRow[]);
}
