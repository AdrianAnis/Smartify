import { NextRequest, NextResponse } from "next/server";
import { requireKelasOwner, serverError } from "@/lib/kelas/access.server";
import { listPermintaan } from "@/lib/kelas/kelas.server";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;
    const response = NextResponse.json({ permintaan: await listPermintaan(auth.kelas) });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return serverError("Daftar permintaan error", error);
  }
}
