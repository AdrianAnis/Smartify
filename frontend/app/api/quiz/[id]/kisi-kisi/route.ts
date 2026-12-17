import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { ActionError, actionErrorResponse } from "@/lib/api/action-error";
import { requireQuizOwner } from "@/lib/quiz/quiz-owner";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { requireFeature } from "@/lib/subscription/require-feature";
import { QuotaLimitError } from "@/lib/subscription/quota.server";
import { KisiKisiError } from "@/lib/kisi-kisi/generate";
import { KISI_SELECT, createKisiKisi, toKisiResponse, type KisiRow } from "@/lib/kisi-kisi/create.server";

export const maxDuration = 60;

export async function GET(request: NextRequest, ctx: RouteContext<"/api/quiz/[id]/kisi-kisi">) {
  try {
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;

    const { data, error } = await supabaseServer
      .from("kisi_kisi")
      .select(KISI_SELECT)
      .eq("kuis_id", owner.kuis.kuis_id)
      .order("dibuat_at", { ascending: false })
      .limit(20);
    if (error) throw error;

    return NextResponse.json({ kisiKisi: (data as KisiRow[]).map(toKisiResponse) });
  } catch (error) {
    console.error("List kisi-kisi error:", error);
    return NextResponse.json({ error: "Riwayat kisi-kisi belum bisa dimuat. Coba lagi sebentar lagi." }, { status: 500 });
  }
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/quiz/[id]/kisi-kisi">) {
  try {
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;

    const feature = requireFeature(owner.user, "kisiKisi");
    if (!feature.ok) return feature.response;

    const limit = await checkRateLimit(rulesFor("aiFeature", request, owner.user.email));
    if (!limit.allowed) return tooManyRequests(limit.retryAfter);

    const kisi = await createKisiKisi({
      userId: owner.user.user_id,
      kuis: owner.kuis,
      subscription: feature.subscription,
    });

    return NextResponse.json({ kisi });
  } catch (error) {
    if (error instanceof ActionError) return actionErrorResponse(error);
    if (error instanceof QuotaLimitError) {
      return NextResponse.json({ error: error.message, code: "SUBSCRIPTION_LIMIT" }, { status: 403 });
    }
    if (error instanceof KisiKisiError) return NextResponse.json({ error: error.message }, { status: 502 });
    console.error("Generate kisi-kisi error:", error);
    return NextResponse.json({ error: "Kisi-kisi belum berhasil dibuat. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
