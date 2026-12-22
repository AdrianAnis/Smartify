import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { jsonError, readBody, requireRole, serverError } from "@/lib/kelas/access.server";
import { firstIssueMessage, gabungKelasSchema } from "@/lib/kelas/rules";
import { supabaseServer } from "@/lib/supabase/server";

const GABUNG_ERRORS: Record<string, [string, number]> = {
  tidak_ditemukan: ["Kode kelas tidak ditemukan. Periksa lagi kode dari guru.", 404],
  diarsipkan: ["Kelas ini sudah diarsipkan dan tidak menerima anggota baru.", 409],
  perlu_undangan: ["Anda sudah dikeluarkan dari kelas ini. Minta guru memulihkan keanggotaan Anda.", 403],
  baru_ditolak: ["Permintaan Anda ke kelas ini baru saja ditolak. Coba lagi besok atau hubungi guru Anda.", 409],
  penuh: ["Kelas sudah penuh. Hubungi guru Anda.", 409],
  antrean_penuh: ["Permintaan ke kelas ini sedang banyak. Coba lagi setelah guru meninjaunya.", 409],
  bukan_siswa: ["Hanya akun siswa yang bisa bergabung ke kelas.", 403],
};

export async function POST(request: NextRequest) {
  const auth = await requireRole(request, "siswa");
  if (!auth.ok) return auth.response;

  const limit = await checkRateLimit(rulesFor("gabungKelas", request, String(auth.user.user_id)), { failClosed: true });
  if (!limit.allowed) return tooManyRequests(limit.retryAfter);

  const parsed = gabungKelasSchema.safeParse(await readBody(request));
  if (!parsed.success) return jsonError(firstIssueMessage(parsed.error), 400);

  try {
    const { data, error } = await supabaseServer.rpc("gabung_kelas", {
      p_siswa_id: auth.user.user_id,
      p_kode_gabung: parsed.data.kode,
    });
    if (error) throw error;
    const row = Array.isArray(data) ? (data[0] as { hasil: string; kelas_public_id: string | null } | undefined) : undefined;
    if (!row) throw new Error("gabung_kelas tidak mengembalikan hasil");

    if (row.kelas_public_id && (row.hasil === "menunggu" || row.hasil === "sudah_menunggu" || row.hasil === "sudah_anggota")) {
      return NextResponse.json({
        id: row.kelas_public_id,
        status: row.hasil === "sudah_anggota" ? "aktif" : "menunggu",
      });
    }
    const failure = GABUNG_ERRORS[row.hasil] ?? ["Gagal bergabung ke kelas.", 400];
    return jsonError(failure[0], failure[1]);
  } catch (error) {
    return serverError("Gabung kelas error", error);
  }
}
