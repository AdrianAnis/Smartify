import "server-only";
import type { NextRequest } from "next/server";
import { getUserFromRequest } from "@/lib/auth/auth-service";
import { generateSessionToken } from "@/lib/classroom/session";
import { isActiveMember } from "@/lib/kelas/access.server";
import { fotoTampil } from "@/lib/profil/foto";
import { supabaseServer } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function isNamaAvailable(kuisId: number, nama: string) {
  const { data } = await supabaseServer
    .from("peserta_kuis")
    .select("peserta_id")
    .eq("kuis_id", kuisId)
    .eq("nama", nama)
    .maybeSingle();

  return !data;
}

export async function joinAsParticipant(
  kuisId: number,
  sesiId: number,
  nama: string,
) {
  const available = await isNamaAvailable(kuisId, nama);
  if (!available) {
    throw new Error("Nama sudah digunakan. Pilih nama lain.");
  }

  const sessionToken = generateSessionToken();

  const { data: peserta, error } = await supabaseServer
    .from("peserta_kuis")
    .insert({
      kuis_id: kuisId,
      sesi_id: sesiId,
      nama,
      session_token: sessionToken,
      status: "menunggu",
    })
    .select("peserta_id, nama, status")
    .single();

  if (error || !peserta) {
    if (error?.code === "23505") {
      throw new Error("Nama sudah digunakan. Pilih nama lain.");
    }
    throw new Error("Gagal bergabung ke kuis");
  }

  return { peserta, sessionToken };
}

interface PesertaDenganKelas {
  peserta_id: number;
  kuis_id: number;
  sesi_id: number;
  nama: string;
  status: string;
  tab_violations: number;
  siswa_id: number | null;
  kuis: { kelas_id: number | null } | null;
}

async function bolehMemakaiPeserta(request: NextRequest, peserta: PesertaDenganKelas, cukupPemilik: boolean) {
  const kelasId = peserta.kuis?.kelas_id;
  if (typeof kelasId !== "number") return true;
  const user = await getUserFromRequest(request);
  if (!user || peserta.siswa_id === null || user.user_id !== peserta.siswa_id) return false;
  return cukupPemilik || isActiveMember(kelasId, user.user_id);
}

export async function getParticipantByToken(sessionToken: string, request: NextRequest, opsi: { cukupPemilik?: boolean } = {}) {
  const { data } = await supabaseServer
    .from("peserta_kuis")
    .select("peserta_id, kuis_id, sesi_id, nama, status, tab_violations, siswa_id, kuis(kelas_id)")
    .eq("session_token", sessionToken)
    .maybeSingle();
  if (!data) return null;

  const peserta = data as unknown as PesertaDenganKelas;
  if (!(await bolehMemakaiPeserta(request, peserta, opsi.cukupPemilik ?? false))) return null;
  const { peserta_id, kuis_id, sesi_id, nama, status, tab_violations, siswa_id } = peserta;
  return { peserta_id, kuis_id, sesi_id, nama, status, tab_violations, siswa_id };
}

export async function listParticipants(kuisId: number) {
  const { data } = await supabaseServer
    .from("peserta_kuis")
    .select("public_id, peserta_id, nama, status, joined_at, users(avatar_url)")
    .eq("kuis_id", kuisId)
    .order("joined_at", { ascending: true });

  return (data ?? []).map(({ users, ...peserta }) => ({
    ...peserta,
    foto: fotoTampil((users as unknown as { avatar_url: string | null } | null)?.avatar_url),
  }));
}

export async function resolvePesertaId(kuisId: number, publicId: string): Promise<number | null> {
  if (!UUID_RE.test(publicId)) return null;
  const { data } = await supabaseServer
    .from("peserta_kuis")
    .select("peserta_id")
    .eq("kuis_id", kuisId)
    .eq("public_id", publicId)
    .maybeSingle();
  return data?.peserta_id ?? null;
}

export async function kickParticipant(pesertaId: number, kuisId: number) {
  const { error } = await supabaseServer
    .from("peserta_kuis")
    .delete()
    .eq("peserta_id", pesertaId)
    .eq("kuis_id", kuisId);

  if (error) throw new Error("Gagal mengeluarkan peserta");
}
