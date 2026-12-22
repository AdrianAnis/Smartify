import { NextRequest, NextResponse } from "next/server";
import { jsonError, requireKelasOwner, serverError } from "@/lib/kelas/access.server";
import { hapusMateri, materiGuru } from "@/lib/materi/materi.server";

type Ctx = { params: Promise<{ id: string; materiId: string }> };

export async function DELETE(request: NextRequest, ctx: Ctx) {
  const { id, materiId } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;
    if (!(await hapusMateri(auth.user.user_id, auth.kelas.kelas_id, materiId))) return jsonError("Materi tidak ditemukan.", 404);
    return NextResponse.json(await materiGuru(auth.user, auth.kelas.kelas_id));
  } catch (error) {
    return serverError("Hapus materi error", error);
  }
}
