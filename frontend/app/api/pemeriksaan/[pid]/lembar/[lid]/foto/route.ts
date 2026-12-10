import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { PAPER_BUCKET } from "@/lib/paper/constants";
import { requirePemeriksaanOwner } from "@/lib/paper/pemeriksaan.server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SIGNED_URL_SECONDS = 120;

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/pemeriksaan/[pid]/lembar/[lid]/foto">) {
  try {
    const { pid, lid } = await ctx.params;
    const owner = await requirePemeriksaanOwner(request, pid);
    if (!owner.ok) return owner.response;
    if (!UUID_RE.test(lid)) return NextResponse.json({ error: "Lembar tidak ditemukan" }, { status: 404 });

    const { data: sheet } = await supabaseServer
      .from("lembar_jawaban")
      .select("storage_paths")
      .eq("pemeriksaan_id", owner.pemeriksaan.pemeriksaan_id)
      .eq("public_id", lid)
      .maybeSingle();
    if (!sheet) return NextResponse.json({ error: "Lembar tidak ditemukan" }, { status: 404 });

    const paths = (sheet.storage_paths ?? []) as string[];
    if (paths.length === 0) return NextResponse.json({ urls: [] });

    const { data, error } = await supabaseServer.storage.from(PAPER_BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS);
    if (error) throw error;

    return NextResponse.json(
      { urls: (data ?? []).map((item) => item.signedUrl).filter(Boolean) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Sign sheet photo error:", error);
    return NextResponse.json({ error: "Foto belum bisa ditampilkan. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
