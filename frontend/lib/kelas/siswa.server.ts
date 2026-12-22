import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import { KELAS_COLUMNS, type KelasRow } from "./access.server";
import { listKuisKelas } from "./kelas.server";
import { fotoTampil } from "@/lib/profil/foto";
import { bacaPilihanTema } from "./tema";
import { KELAS_TERBARU_LIMIT, kuisBelumDikerjakan, peristiwaKuis, peristiwaTerbaru, type PeristiwaKelas } from "./ringkasan-siswa";
import type {
  BerandaSiswaResponse,
  KelasSiswaDetail,
  KelasSiswaSummary,
  KelasTerbaruSiswa,
  KuisSiswa,
  KuisSiswaDiKelas,
  PermintaanSiswa,
  StatusKuis,
  StatusPermintaan,
} from "./types";

type KelasWithGuru = KelasRow & { users: { nama: string; avatar_url: string | null } | null };

function toSiswaSummary(row: KelasWithGuru): KelasSiswaSummary {
  return {
    id: row.public_id,
    tema: bacaPilihanTema(row.tema_warna, row.tema_motif),
    nama: row.nama,
    jenjang: row.jenjang,
    mataPelajaran: row.mata_pelajaran,
    tahunAjaran: row.tahun_ajaran,
    namaGuru: row.users?.nama ?? "Guru",
    fotoGuru: fotoTampil(row.users?.avatar_url),
    isArchived: row.is_archived,
  };
}

async function kelasByStatus(siswaId: number, statuses: string[]) {
  const { data: anggota, error } = await supabaseServer
    .from("kelas_anggota")
    .select("kelas_id, status, joined_at")
    .eq("siswa_id", siswaId)
    .in("status", statuses);
  if (error) throw error;
  const anggotaById = new Map(
    ((anggota ?? []) as { kelas_id: number; status: string; joined_at: string }[]).map((row) => [row.kelas_id, row]),
  );
  const statusById = new Map([...anggotaById].map(([id, row]) => [id, row.status]));
  if (statusById.size === 0) return [];

  const { data, error: kelasError } = await supabaseServer
    .from("kelas")
    .select(`${KELAS_COLUMNS}, users!kelas_guru_id_fkey(nama, avatar_url)`)
    .in("kelas_id", [...statusById.keys()])
    .order("is_archived", { ascending: true })
    .order("created_at", { ascending: false });
  if (kelasError) throw kelasError;
  return ((data ?? []) as unknown as KelasWithGuru[]).map((row) => ({
    row,
    status: statusById.get(row.kelas_id) ?? "",
    joinedAt: anggotaById.get(row.kelas_id)?.joined_at ?? row.created_at,
  }));
}

type KelasAnggota = Awaited<ReturnType<typeof kelasByStatus>>[number];

function toPermintaan({ row, status }: KelasAnggota): PermintaanSiswa {
  return { ...toSiswaSummary(row), status: status as StatusPermintaan };
}

export async function listKelasForSiswa(siswaId: number): Promise<KelasTerbaruSiswa[]> {
  return kelasDenganPembaruan(await kelasByStatus(siswaId, ["aktif"]));
}

export async function listPermintaanSiswa(siswaId: number): Promise<PermintaanSiswa[]> {
  return (await kelasByStatus(siswaId, ["menunggu", "ditolak"])).filter(({ row }) => !row.is_archived).map(toPermintaan);
}

async function kuisPerKelas(kelasRows: KelasRow[], siswaId: number): Promise<Map<number, KuisSiswa[]>> {
  const kuis = await listKuisKelas(kelasRows.map((row) => row.kelas_id));
  const visible = kuis.filter((row) => row.status !== "draft");
  const kuisIds = visible.map((row) => row.kuis_id);
  const openIds = visible.filter((row) => row.status === "waiting" || row.status === "ongoing").map((row) => row.kuis_id);

  const [peserta, sesi] = await Promise.all([
    kuisIds.length
      ? supabaseServer.from("peserta_kuis").select("peserta_id, kuis_id, status").eq("siswa_id", siswaId).in("kuis_id", kuisIds)
      : Promise.resolve({ data: [], error: null }),
    openIds.length
      ? supabaseServer.from("sesi_kuis").select("kuis_id, qr_token").in("kuis_id", openIds).eq("is_active", true)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (peserta.error || sesi.error) throw peserta.error ?? sesi.error;

  const pesertaRows = (peserta.data ?? []) as { peserta_id: number; kuis_id: number; status: string }[];
  const hasil = pesertaRows.length
    ? await supabaseServer
        .from("hasil_kuis")
        .select("peserta_id, score, status_kelulusan")
        .in("peserta_id", pesertaRows.map((row) => row.peserta_id))
    : { data: [], error: null };
  if (hasil.error) throw hasil.error;

  const pesertaByKuis = new Map(pesertaRows.map((row) => [row.kuis_id, row]));
  const hasilByPeserta = new Map(
    ((hasil.data ?? []) as { peserta_id: number; score: number | string | null; status_kelulusan: string | null }[]).map((row) => [
      row.peserta_id,
      row,
    ]),
  );
  const tokenByKuis = new Map(((sesi.data ?? []) as { kuis_id: number; qr_token: string }[]).map((row) => [row.kuis_id, row.qr_token]));
  const archivedIds = new Set(kelasRows.filter((row) => row.is_archived).map((row) => row.kelas_id));

  const result = new Map<number, KuisSiswa[]>(kelasRows.map((row) => [row.kelas_id, []]));
  for (const row of visible) {
    if (row.kelas_id === null) continue;
    const pesertaRow = pesertaByKuis.get(row.kuis_id);
    const nilai = pesertaRow ? hasilByPeserta.get(pesertaRow.peserta_id) : undefined;
    const showResult = row.status === "selesai" && nilai;
    const dikerjakan = pesertaRow?.status === "selesai" || Boolean(nilai);
    const bolehMasuk = row.status === "waiting" || (row.status === "ongoing" && Boolean(pesertaRow) && !dikerjakan);
    result.get(row.kelas_id)?.push({
      id: row.public_id,
      judul: row.judul,
      status: row.status,
      totalSoal: row.total_soal,
      durasiMenit: row.durasi_menit,
      kkm: row.kkm,
      joinToken: archivedIds.has(row.kelas_id) || !bolehMasuk ? null : (tokenByKuis.get(row.kuis_id) ?? null),
      nilai: showResult && nilai.score !== null ? Number(nilai.score) : null,
      lulus: showResult ? nilai.status_kelulusan === "lulus" : null,
      dikerjakan,
      ikut: Boolean(pesertaRow),
    });
  }
  return result;
}

export async function kelasDetailForSiswa(kelas: KelasRow, siswaId: number): Promise<KelasSiswaDetail> {
  const [guru, kuis] = await Promise.all([
    supabaseServer.from("users").select("nama, avatar_url").eq("user_id", kelas.guru_id).maybeSingle(),
    kuisPerKelas([kelas], siswaId),
  ]);
  if (guru.error) throw guru.error;

  return {
    kelas: toSiswaSummary({ ...kelas, users: guru.data as { nama: string; avatar_url: string | null } | null }),
    kuis: kuis.get(kelas.kelas_id) ?? [],
  };
}

async function kuisDiKelas(kelasRows: KelasWithGuru[], siswaId: number) {
  const kuis = await kuisPerKelas(kelasRows, siswaId);
  const items: KuisSiswaDiKelas[] = kelasRows.flatMap((row) => {
    const kelas = toSiswaSummary(row);
    const ringkas = { id: kelas.id, nama: kelas.nama, mataPelajaran: kelas.mataPelajaran, isArchived: kelas.isArchived };
    return (kuis.get(row.kelas_id) ?? []).map((item) => ({ ...item, kelas: ringkas }));
  });
  return items;
}

export async function kuisSemuaKelasSiswa(siswaId: number) {
  const kelasRows = (await kelasByStatus(siswaId, ["aktif"])).map(({ row }) => row);
  return { jumlahKelas: kelasRows.length, kuis: await kuisDiKelas(kelasRows, siswaId) };
}

async function kelasDenganPembaruan(aktif: KelasAnggota[]): Promise<KelasTerbaruSiswa[]> {
  if (aktif.length === 0) return [];
  const ids = aktif.map(({ row }) => row.kelas_id);
  const [materi, kuis] = await Promise.all([
    supabaseServer.from("materi").select("kelas_id, judul, created_at").in("kelas_id", ids).gt("expires_at", new Date().toISOString()),
    supabaseServer.from("kuis").select("kelas_id, judul, status, updated_at").in("kelas_id", ids).neq("status", "draft"),
  ]);
  if (materi.error || kuis.error) throw materi.error ?? kuis.error;

  const peristiwa = new Map<number, PeristiwaKelas[]>(aktif.map(({ row, joinedAt }) => [row.kelas_id, [{ waktu: joinedAt, teks: "Anda bergabung ke kelas ini" }]]));
  for (const item of (materi.data ?? []) as { kelas_id: number; judul: string; created_at: string }[]) {
    peristiwa.get(item.kelas_id)?.push({ waktu: item.created_at, teks: `Materi baru: ${item.judul}` });
  }
  for (const item of (kuis.data ?? []) as { kelas_id: number; judul: string; status: StatusKuis; updated_at: string }[]) {
    const event = peristiwaKuis(item.status, item.judul, item.updated_at);
    if (event) peristiwa.get(item.kelas_id)?.push(event);
  }

  return aktif
    .map(({ row, joinedAt }) => {
      const terbaru = peristiwaTerbaru(peristiwa.get(row.kelas_id) ?? []) ?? { waktu: joinedAt, teks: "Anda bergabung ke kelas ini" };
      return { ...toSiswaSummary(row), aktivitasTerakhir: terbaru.waktu, pembaruan: terbaru.teks };
    })
    .sort((a, b) => Number(a.isArchived) - Number(b.isArchived) || Date.parse(b.aktivitasTerakhir) - Date.parse(a.aktivitasTerakhir));
}

export async function berandaSiswa(siswaId: number): Promise<BerandaSiswaResponse> {
  const [anggota, punyaProfil] = await Promise.all([kelasByStatus(siswaId, ["aktif", "menunggu"]), hasProfilBelajar(siswaId)]);
  const aktif = anggota.filter(({ status }) => status === "aktif");
  const [kuis, terbaru] = await Promise.all([
    kuisDiKelas(aktif.map(({ row }) => row), siswaId),
    kelasDenganPembaruan(aktif.filter(({ row }) => !row.is_archived)),
  ]);
  return {
    kuis: kuisBelumDikerjakan(kuis),
    jumlahKelas: aktif.length,
    punyaProfil,
    kelasTerbaru: terbaru.slice(0, KELAS_TERBARU_LIMIT),
    permintaan: anggota.filter(({ status, row }) => status === "menunggu" && !row.is_archived).map(toPermintaan),
  };
}

export async function hasProfilBelajar(siswaId: number) {
  const { data, error } = await supabaseServer.from("profil_belajar").select("siswa_id").eq("siswa_id", siswaId).maybeSingle();
  if (error) throw error;
  return Boolean(data);
}
