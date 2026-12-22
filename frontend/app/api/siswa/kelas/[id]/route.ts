import { NextRequest, NextResponse } from "next/server";
import { requireKelasMember, serverError } from "@/lib/kelas/access.server";
import { kelasDetailForSiswa } from "@/lib/kelas/siswa.server";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasMember(request, id);
    if (!auth.ok) return auth.response;
    return NextResponse.json(await kelasDetailForSiswa(auth.kelas, auth.user.user_id), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return serverError("Detail kelas siswa error", error);
  }
}
