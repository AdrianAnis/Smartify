import { NextRequest, NextResponse } from "next/server";
import { buildPemeriksaanDetail, requirePemeriksaanOwner } from "@/lib/paper/pemeriksaan.server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/pemeriksaan/[pid]">) {
  try {
    const { pid } = await ctx.params;
    const owner = await requirePemeriksaanOwner(request, pid);
    if (!owner.ok) return owner.response;
    return NextResponse.json({ detail: await buildPemeriksaanDetail(owner.pemeriksaan) });
  } catch (error) {
    console.error("Get paper check error:", error);
    return NextResponse.json({ error: "Data pemeriksaan belum bisa dimuat. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
