import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest, type SessionUser } from "@/lib/auth/auth-service";
import { getActiveSubscription } from "@/lib/subscription/plans";
import { supabaseServer } from "@/lib/supabase/server";
import { isUuid } from "./rules";

export const KELAS_COLUMNS =
  "kelas_id, public_id, guru_id, nama, jenjang, mata_pelajaran, tahun_ajaran, kode_gabung, max_siswa, is_archived, tema_warna, tema_motif, created_at, updated_at";

export interface KelasRow {
  kelas_id: number;
  public_id: string;
  guru_id: number;
  nama: string;
  jenjang: string;
  mata_pelajaran: string | null;
  tahun_ajaran: string;
  kode_gabung: string;
  max_siswa: number;
  is_archived: boolean;
  tema_warna: string | null;
  tema_motif: string | null;
  created_at: string;
  updated_at: string;
}

type Failure = { ok: false; response: NextResponse };
type RoleResult = { ok: true; user: SessionUser } | Failure;
type KelasResult = { ok: true; user: SessionUser; kelas: KelasRow } | Failure;

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

const NOT_FOUND = "Kelas tidak ditemukan.";

export async function requireRole(request: NextRequest, role: "guru" | "siswa"): Promise<RoleResult> {
  const user = await getUserFromRequest(request);
  if (!user) return { ok: false, response: jsonError("Sesi Anda sudah berakhir. Silakan masuk lagi.", 401) };
  if (user.role !== role) return { ok: false, response: jsonError("Akun Anda tidak punya akses ke fitur ini.", 403) };
  return { ok: true, user };
}

export async function fetchKelas(publicId: string): Promise<KelasRow | null> {
  if (!isUuid(publicId)) return null;
  const { data, error } = await supabaseServer.from("kelas").select(KELAS_COLUMNS).eq("public_id", publicId).maybeSingle();
  if (error) throw new Error("Gagal memuat kelas");
  return data as KelasRow | null;
}

export async function findOwnedActiveKelas(guruId: number, publicId: string): Promise<KelasRow | null> {
  const kelas = await fetchKelas(publicId);
  return kelas && kelas.guru_id === guruId && !kelas.is_archived ? kelas : null;
}

export async function requireKelasOwner(request: NextRequest, rawId: string): Promise<KelasResult> {
  const auth = await requireRole(request, "guru");
  if (!auth.ok) return auth;
  const kelas = await fetchKelas(rawId);
  if (!kelas || kelas.guru_id !== auth.user.user_id) return { ok: false, response: jsonError(NOT_FOUND, 404) };
  return { ok: true, user: auth.user, kelas };
}

export async function requireKelasMember(request: NextRequest, rawId: string): Promise<KelasResult> {
  const auth = await requireRole(request, "siswa");
  if (!auth.ok) return auth;
  const kelas = await fetchKelas(rawId);
  if (!kelas || !(await isActiveMember(kelas.kelas_id, auth.user.user_id))) {
    return { ok: false, response: jsonError(NOT_FOUND, 404) };
  }
  return { ok: true, user: auth.user, kelas };
}

export async function isActiveMember(kelasId: number, siswaId: number) {
  const { data, error } = await supabaseServer
    .from("kelas_anggota")
    .select("status")
    .eq("kelas_id", kelasId)
    .eq("siswa_id", siswaId)
    .maybeSingle();
  if (error) throw new Error("Gagal memeriksa keanggotaan kelas");
  return data?.status === "aktif";
}

export function kelasLimitFor(user: SessionUser): number | null | "tanpa_paket" {
  const subscription = getActiveSubscription({
    subscriptionStatus: user.subscription_status,
    expiredAt: user.expired_at,
    periodStartedAt: user.period_started_at,
  });
  if (!subscription) return "tanpa_paket";
  return subscription.plan.maxKelas;
}

export async function readBody(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function serverError(context: string, error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "unknown";
  console.error(`${context}:`, code);
  return jsonError("Server sedang bermasalah. Coba lagi beberapa saat lagi.", 500);
}
