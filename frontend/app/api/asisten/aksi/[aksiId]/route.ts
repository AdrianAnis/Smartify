import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ActionError, actionErrorResponse } from "@/lib/api/action-error";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { cancelAksi, confirmAksi } from "@/lib/asisten/aksi.server";
import { requireAsisten } from "@/lib/asisten/request.server";

export const maxDuration = 60;

const bodySchema = z.object({ keputusan: z.enum(["lanjutkan", "batal"]) });

export async function POST(request: NextRequest, ctx: RouteContext<"/api/asisten/aksi/[aksiId]">) {
  try {
    const access = await requireAsisten(request);
    if (!access.ok) return access.response;
    const { user, subscription } = access;

    const { aksiId } = await ctx.params;
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!z.string().uuid().safeParse(aksiId).success || !parsed.success) {
      return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
    }

    if (parsed.data.keputusan === "batal") {
      return NextResponse.json({ aksi: await cancelAksi(user.user_id, aksiId) });
    }

    const limit = await checkRateLimit(rulesFor("aiFeature", request, user.email));
    if (!limit.allowed) return tooManyRequests(limit.retryAfter);

    return NextResponse.json({ aksi: await confirmAksi(user.user_id, subscription, aksiId) });
  } catch (error) {
    if (error instanceof ActionError) return actionErrorResponse(error);
    console.error("Asisten aksi route error:", error);
    return NextResponse.json({ error: "Tindakan belum bisa diproses. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
