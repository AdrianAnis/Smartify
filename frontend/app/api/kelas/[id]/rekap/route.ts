import { NextRequest, NextResponse } from "next/server";
import { requireKelasOwner, serverError } from "@/lib/kelas/access.server";
import { loadRekap } from "@/lib/kelas/kelas.server";
import { rekapToCsv } from "@/lib/kelas/rekap";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;

    const rekap = await loadRekap(auth.kelas.kelas_id);
    if (request.nextUrl.searchParams.get("format") !== "csv") {
      return NextResponse.json(rekap, { headers: { "Cache-Control": "no-store" } });
    }

    const fileName = `Rekap_${auth.kelas.nama.replace(/[^a-zA-Z0-9_-]/g, "_")}.csv`;
    return new NextResponse(rekapToCsv(rekap), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return serverError("Rekap kelas error", error);
  }
}
