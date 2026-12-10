import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PaperCheckError, requirePemeriksaanOwner, savePemeriksaan } from "@/lib/paper/pemeriksaan.server";

const bodySchema = z.object({ hapusFotoSekarang: z.boolean() });

export async function POST(request: NextRequest, ctx: RouteContext<"/api/pemeriksaan/[pid]/simpan">) {
  try {
    const { pid } = await ctx.params;
    const owner = await requirePemeriksaanOwner(request, pid);
    if (!owner.ok) return owner.response;

    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });

    const saved = await savePemeriksaan(owner.pemeriksaan, parsed.data.hapusFotoSekarang);
    return NextResponse.json({ saved, quizId: owner.pemeriksaan.kuis.public_id });
  } catch (error) {
    if (error instanceof PaperCheckError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Save paper check error:", error);
    return NextResponse.json({ error: "Hasil belum tersimpan. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
