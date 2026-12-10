import { after, NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { requireFeature } from "@/lib/subscription/require-feature";
import { getPeriodEnd } from "@/lib/subscription/plans";
import { isVisionConfigured } from "@/lib/ai/google-vision";
import {
  buildPemeriksaanDetail,
  findPemeriksaan,
  processPemeriksaan,
  requirePemeriksaanOwner,
} from "@/lib/paper/pemeriksaan.server";

export const maxDuration = 300;

export async function POST(request: NextRequest, ctx: RouteContext<"/api/pemeriksaan/[pid]/proses">) {
  try {
    const { pid } = await ctx.params;
    const owner = await requirePemeriksaanOwner(request, pid);
    if (!owner.ok) return owner.response;
    const { pemeriksaan, user } = owner;

    const feature = requireFeature(user, "paperCheck");
    if (!feature.ok) return feature.response;
    if (pemeriksaan.status === "disimpan") {
      return NextResponse.json({ error: "Hasil pemeriksaan ini sudah disimpan." }, { status: 409 });
    }
    if (!isVisionConfigured()) {
      return NextResponse.json(
        { error: "Layanan pembaca foto belum dikonfigurasi. Hubungi tim Smartify." },
        { status: 503 },
      );
    }

    const limit = await checkRateLimit(rulesFor("paperProcess", request, user.email));
    if (!limit.allowed) return tooManyRequests(limit.retryAfter);

    const { plan, periodStartedAt } = feature.subscription;
    const { data, error } = await supabaseServer.rpc("reserve_paper_sheets", {
      p_user_id: user.user_id,
      p_pemeriksaan_id: pemeriksaan.pemeriksaan_id,
      p_period_start: periodStartedAt.toISOString(),
      p_max_sheets: plan.paperChecksPerPeriod,
    });
    const row = Array.isArray(data) ? data[0] : null;
    if (error || !row) {
      console.error("reserve_paper_sheets error:", error);
      throw new Error("Gagal memeriksa kuota lembar");
    }
    if (!row.allowed) {
      return NextResponse.json(
        {
          error: `Kuota pemeriksaan kertas paket ${plan.name} tidak cukup: sudah ${row.used} dari ${plan.paperChecksPerPeriod} lembar. Periode berakhir ${getPeriodEnd(periodStartedAt).toLocaleDateString("id-ID")}.`,
          code: "SUBSCRIPTION_LIMIT",
        },
        { status: 403 },
      );
    }

    const fresh = await findPemeriksaan(pemeriksaan.public_id);
    if (!fresh) throw new Error("Pemeriksaan hilang setelah reservasi");

    after(async () => {
      try {
        await processPemeriksaan(fresh);
      } catch (processError) {
        console.error("Background paper processing error:", processError);
      }
    });

    return NextResponse.json({ detail: await buildPemeriksaanDetail(fresh) }, { status: 202 });
  } catch (error) {
    console.error("Start paper processing error:", error);
    return NextResponse.json({ error: "Pemeriksaan belum bisa dimulai. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
