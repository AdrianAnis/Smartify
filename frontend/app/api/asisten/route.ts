import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ActionError, actionErrorResponse } from "@/lib/api/action-error";
import { AiProviderError } from "@/lib/ai/provider";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { clearHistory, getKuota, loadHistory, resolveKonteks, sendMessage } from "@/lib/asisten/chat.server";
import { requireAsisten } from "@/lib/asisten/request.server";
import { logAudit } from "@/lib/asisten/tools.server";
import { MAX_PESAN_LENGTH } from "@/lib/asisten/types";

export const maxDuration = 60;

const quizIdSchema = z.string().uuid();

const bodySchema = z.object({
  pesan: z.string().trim().min(1).max(MAX_PESAN_LENGTH),
  kuisId: quizIdSchema.nullish(),
});

export async function GET(request: NextRequest) {
  try {
    const access = await requireAsisten(request);
    if (!access.ok) return access.response;
    const { user, subscription } = access;

    const rawKuisId = request.nextUrl.searchParams.get("kuisId");
    const kuisId = rawKuisId && quizIdSchema.safeParse(rawKuisId).success ? rawKuisId : null;
    const [pesan, kuota, konteks] = await Promise.all([
      loadHistory(user.user_id),
      getKuota(user.user_id, subscription),
      resolveKonteks(user.user_id, kuisId),
    ]);
    return NextResponse.json({ pesan, kuota, konteks });
  } catch (error) {
    console.error("Load asisten error:", error);
    return NextResponse.json({ error: "Riwayat asisten belum bisa dimuat. Coba lagi sebentar lagi." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const access = await requireAsisten(request);
    if (!access.ok) return access.response;
    const { user, subscription } = access;

    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: `Tulis pesan 1 sampai ${MAX_PESAN_LENGTH} karakter.` }, { status: 400 });
    }

    const limit = await checkRateLimit(rulesFor("asisten", request, user.email));
    if (!limit.allowed) return tooManyRequests(limit.retryAfter);

    const result = await sendMessage({
      userId: user.user_id,
      subscription,
      pesan: parsed.data.pesan,
      kuisId: parsed.data.kuisId ?? null,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ActionError) return actionErrorResponse(error);
    if (error instanceof AiProviderError) return NextResponse.json({ error: error.message }, { status: 502 });
    console.error("Send asisten message error:", error);
    return NextResponse.json({ error: "Pesan belum terkirim. Coba lagi sebentar lagi." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const access = await requireAsisten(request);
    if (!access.ok) return access.response;

    await clearHistory(access.user.user_id);
    await logAudit(access.user.user_id, { tool: "hapus_riwayat", kuisId: null, berhasil: true, ringkasan: "riwayat dihapus" });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Clear asisten history error:", error);
    return NextResponse.json({ error: "Riwayat belum berhasil dihapus. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
