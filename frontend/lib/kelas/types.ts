import type { PilihanTema } from "./tema";

export interface KelasSummary {
  id: string;
  tema: PilihanTema;
  nama: string;
  jenjang: string;
  mataPelajaran: string | null;
  tahunAjaran: string;
  kode: string;
  maxSiswa: number;
  isArchived: boolean;
  jumlahSiswa: number;
  jumlahKuis: number;
  jumlahPermintaan: number;
  aktivitasTerakhir: string;
}

export interface KelasListResponse {
  kelas: KelasSummary[];
  batasKelas: number | null;
  punyaPaket: boolean;
}

export type StatusAnggota = "aktif" | "keluar" | "dikeluarkan";

export interface AnggotaKelas {
  siswaId: string;
  nama: string;
  foto: string | null;
  status: StatusAnggota;
  joinedAt: string;
}

export interface PermintaanGabung {
  siswaId: string;
  nama: string;
  email: string;
  akunDibuat: string;
  dimintaPada: string;
  kelasLain: string[];
}

export type StatusKuis = "draft" | "published" | "waiting" | "ongoing" | "selesai";

export interface KuisKelas {
  id: string;
  judul: string;
  status: StatusKuis;
  totalSoal: number;
  durasiMenit: number;
}

export interface KuisKelasResponse {
  terpasang: KuisKelas[];
  tersedia: KuisKelas[];
}

export interface RekapKuis {
  id: string;
  judul: string;
  kkm: number;
}

export interface RekapSiswa {
  siswaId: string;
  nama: string;
  status: StatusAnggota;
  nilai: Record<string, number | null>;
  rataRata: number | null;
  jumlahRemedial: number;
}

export interface RekapResponse {
  kuis: RekapKuis[];
  siswa: RekapSiswa[];
}

export interface KelasSiswaSummary {
  id: string;
  tema: PilihanTema;
  nama: string;
  jenjang: string;
  mataPelajaran: string | null;
  tahunAjaran: string;
  namaGuru: string;
  fotoGuru: string | null;
  isArchived: boolean;
}

export type StatusPermintaan = "menunggu" | "ditolak";

export interface PermintaanSiswa extends KelasSiswaSummary {
  status: StatusPermintaan;
}

export interface KuisSiswa {
  id: string;
  judul: string;
  status: StatusKuis;
  totalSoal: number;
  durasiMenit: number;
  kkm: number;
  joinToken: string | null;
  nilai: number | null;
  lulus: boolean | null;
  dikerjakan: boolean;
  ikut: boolean;
}

export interface KelasSiswaDetail {
  kelas: KelasSiswaSummary;
  kuis: KuisSiswa[];
}

export interface KuisSiswaDiKelas extends KuisSiswa {
  kelas: Pick<KelasSiswaSummary, "id" | "nama" | "mataPelajaran" | "isArchived">;
}

export interface KelasTerbaruSiswa extends KelasSiswaSummary {
  aktivitasTerakhir: string;
  pembaruan: string;
}

export interface BerandaSiswaResponse {
  kuis: KuisSiswaDiKelas[];
  jumlahKelas: number;
  punyaProfil: boolean;
  kelasTerbaru: KelasTerbaruSiswa[];
  permintaan: PermintaanSiswa[];
}

export interface NilaiMapel {
  mapel: string;
  rataRata: number | null;
  kuis: KuisSiswaDiKelas[];
}

export interface NilaiSiswaResponse {
  mapel: NilaiMapel[];
}
