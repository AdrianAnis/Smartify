import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest, type SessionUser } from "@/lib/auth/auth-service";
import { generateSessionToken } from "@/lib/classroom/session";
import { supabaseServer } from "@/lib/supabase/server";
import { isActiveMember } from "./access.server";
import { candidateName } from "./rules";

const MAX_NAME_SUFFIX = 50;

export type ClassQuizAccess =
  | { kind: "open" }
  | { kind: "member"; user: SessionUser; namaKelas: string }
  | { kind: "denied"; response: NextResponse };

function denied(message: string, status: number, perluMasuk = false) {
  return { kind: "denied" as const, response: NextResponse.json({ error: message, perluMasuk, kuisKelas: true }, { status }) };
}

export async function checkClassQuizAccess(request: NextRequest, kuisId: number): Promise<ClassQuizAccess> {
  const { data, error } = await supabaseServer.from("kuis").select("kelas_id, kelas(nama)").eq("kuis_id", kuisId).maybeSingle();
  if (error) throw error;
  const kelasId = typeof data?.kelas_id === "number" ? data.kelas_id : null;
  const namaKelas = (data?.kelas as unknown as { nama: string } | null)?.nama ?? "";
  if (kelasId === null) return { kind: "open" };

  const user = await getUserFromRequest(request);
  if (!user) return denied("Kuis ini khusus anggota kelas. Masuk dengan akun siswa Anda.", 401, true);
  if (user.role !== "siswa") return denied("Kuis ini khusus siswa anggota kelas.", 403);
  if (!(await isActiveMember(kelasId, user.user_id))) {
    return denied("Anda belum terdaftar di kelas ini. Gabung ke kelas dengan kode dari guru.", 403);
  }
  return { kind: "member", user, namaKelas };
}

export interface StudentParticipant {
  peserta_id: number;
  nama: string;
  status: string;
  session_token: string;
}

export async function findStudentParticipant(kuisId: number, siswaId: number): Promise<StudentParticipant | null> {
  const { data, error } = await supabaseServer
    .from("peserta_kuis")
    .select("peserta_id, nama, status, session_token")
    .eq("kuis_id", kuisId)
    .eq("siswa_id", siswaId)
    .maybeSingle();
  if (error) throw error;
  return data as StudentParticipant | null;
}

export async function joinAsStudent(kuisId: number, sesiId: number, user: SessionUser): Promise<StudentParticipant> {
  for (let attempt = 0; attempt < MAX_NAME_SUFFIX; attempt += 1) {
    const sessionToken = generateSessionToken();
    const { data, error } = await supabaseServer
      .from("peserta_kuis")
      .insert({
        kuis_id: kuisId,
        sesi_id: sesiId,
        siswa_id: user.user_id,
        nama: candidateName(user.nama, attempt),
        session_token: sessionToken,
        status: "menunggu",
      })
      .select("peserta_id, nama, status, session_token")
      .single();

    if (!error && data) return data as StudentParticipant;
    if (error?.code !== "23505") throw error ?? new Error("Gagal bergabung ke kuis");

    const existing = await findStudentParticipant(kuisId, user.user_id);
    if (existing) return existing;
  }
  throw new Error("Gagal bergabung ke kuis");
}
