import { NextRequest, NextResponse } from "next/server";
import { jsonError, requireRole, serverError } from "@/lib/kelas/access.server";
import type { MateriDetailSiswa } from "@/lib/materi/konten";
import { materiUntukSiswa, ringkasMateriSiswa } from "@/lib/materi/materi.server";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireRole(request, "siswa");
    if (!auth.ok) return auth.response;
    const materi = await materiUntukSiswa(auth.user.user_id, id);
    if (!materi) return jsonError("Materi tidak ditemukan.", 404);
    const body: MateriDetailSiswa = ringkasMateriSiswa(materi);
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError("Detail materi error", error);
  }
}
