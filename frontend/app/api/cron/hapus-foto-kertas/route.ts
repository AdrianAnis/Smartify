import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { deleteSheetPhotos } from "@/lib/paper/pemeriksaan.server";

const BATCH_SIZE = 200;

export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest, secret: string) {
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET belum diisi" }, { status: 503 });
  if (!isAuthorized(request, secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { data, error } = await supabaseServer
      .from("lembar_jawaban")
      .select("lembar_id, storage_paths")
      .is("dihapus_at", null)
      .lte("hapus_setelah", new Date().toISOString())
      .limit(BATCH_SIZE);
    if (error) throw error;

    const deleted = await deleteSheetPhotos(
      (data ?? []) as { lembar_id: number; storage_paths: string[] }[],
      `retensi ${new Date().toISOString()}`,
    );
    return NextResponse.json({ deleted });
  } catch (error) {
    console.error("Paper photo cleanup error:", error);
    return NextResponse.json({ error: "Pembersihan foto gagal" }, { status: 500 });
  }
}
