import { NextRequest, NextResponse } from "next/server";
import { requireKelasOwner, serverError } from "@/lib/kelas/access.server";
import { listAnggota } from "@/lib/kelas/kelas.server";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;
    return NextResponse.json({ anggota: await listAnggota(auth.kelas.kelas_id) });
  } catch (error) {
    return serverError("Daftar anggota error", error);
  }
}
