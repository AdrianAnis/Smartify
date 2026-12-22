import { NextRequest, NextResponse } from "next/server";
import { fetchKelas, jsonError, requireRole, serverError } from "@/lib/kelas/access.server";
import { supabaseServer } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const auth = await requireRole(request, "siswa");
  if (!auth.ok) return auth.response;

  try {
    const kelas = await fetchKelas(id);
    if (!kelas) return jsonError("Permintaan tidak ditemukan.", 404);

    const { data, error } = await supabaseServer
      .from("kelas_anggota")
      .update({ status: "keluar" })
      .eq("kelas_id", kelas.kelas_id)
      .eq("siswa_id", auth.user.user_id)
      .in("status", ["menunggu", "ditolak"])
      .select("siswa_id");
    if (error) throw error;
    if (!data?.length) return jsonError("Permintaan tidak ditemukan.", 404);
    return NextResponse.json({ status: "dibatalkan" });
  } catch (error) {
    return serverError("Batal permintaan error", error);
  }
}
