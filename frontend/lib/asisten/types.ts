export const MAX_PESAN_LENGTH = 2000;

export type AksiJenis = "buat_kisi_kisi" | "buat_remedial";
export type AksiStatus = "menunggu" | "diproses" | "selesai" | "dibatalkan" | "gagal";

export interface AsistenTautan {
  label: string;
  href: string;
}

export interface AsistenAksi {
  id: string;
  jenis: AksiJenis;
  ringkasan: string;
  status: AksiStatus;
  hasilHref: string | null;
  pesanGagal: string | null;
}

export interface AsistenPesan {
  id: number;
  peran: "guru" | "asisten";
  isi: string;
  tautan: AsistenTautan[];
  aksi: AsistenAksi[];
  dibuatAt: string;
}

export interface AsistenKuota {
  used: number;
  limit: number | null;
}

export interface AsistenKonteks {
  id: string;
  judul: string;
}

export interface AsistenState {
  pesan: AsistenPesan[];
  kuota: AsistenKuota;
  konteks: AsistenKonteks | null;
}

export interface KirimPesanResponse {
  pesan: AsistenPesan[];
  kuota: AsistenKuota;
}
