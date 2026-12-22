import { NextRequest, NextResponse } from "next/server";
import { requireKelasMember, serverError } from "@/lib/kelas/access.server";
import type { MateriSiswaResponse } from "@/lib/materi/konten";
import { listMateriKelas } from "@/lib/materi/materi.server";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasMember(request, id);
    if (!auth.ok) return auth.response;
    const body: MateriSiswaResponse = { materi: await listMateriKelas(auth.kelas.kelas_id) };
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError("Materi siswa error", error);
  }
}
