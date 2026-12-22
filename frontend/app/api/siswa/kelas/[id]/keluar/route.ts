import { NextRequest, NextResponse } from "next/server";
import { jsonError, requireKelasMember, serverError } from "@/lib/kelas/access.server";
import { lepasDariKuisBerjalan } from "@/lib/kelas/kelas.server";
import { supabaseServer } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasMember(request, id);
    if (!auth.ok) return auth.response;

    const { data, error } = await supabaseServer
      .from("kelas_anggota")
      .update({ status: "keluar" })
      .eq("kelas_id", auth.kelas.kelas_id)
      .eq("siswa_id", auth.user.user_id)
      .eq("status", "aktif")
      .select("siswa_id");
    if (error) throw error;
    if (!data?.length) return jsonError("Kelas tidak ditemukan.", 404);
    await lepasDariKuisBerjalan(auth.kelas.kelas_id, auth.user.user_id);
    return NextResponse.json({ status: "keluar" });
  } catch (error) {
    return serverError("Keluar kelas error", error);
  }
}
