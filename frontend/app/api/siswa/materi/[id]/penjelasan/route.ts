import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { jsonError, readBody, requireRole, serverError } from "@/lib/kelas/access.server";
import { MateriAiError } from "@/lib/materi/ai.server";
import { permintaanPenjelasanSchema } from "@/lib/materi/konten";
import {
  PenjelasanTerkunciError,
  buatPenjelasan,
  materiUntukSiswa,
  penjelasanTersimpan,
  ringkasMateriSiswa,
} from "@/lib/materi/materi.server";

export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

const NO_STORE = { "Cache-Control": "no-store" };

async function siapkan(request: NextRequest, id: string, rawTopik: unknown) {
  const auth = await requireRole(request, "siswa");
  if (!auth.ok) return auth;
  const parsed = permintaanPenjelasanSchema.safeParse({ topik: rawTopik });
  if (!parsed.success) return { ok: false as const, response: jsonError("Topik tidak ditemukan.", 404) };
  const materi = await materiUntukSiswa(auth.user.user_id, id);
  if (!materi) return { ok: false as const, response: jsonError("Materi tidak ditemukan.", 404) };
  const topik = ringkasMateriSiswa(materi).materi.topik[parsed.data.topik];
  if (!topik) return { ok: false as const, response: jsonError("Topik tidak ditemukan.", 404) };
  return { ok: true as const, user: auth.user, materi, topik };
}

export async function POST(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const body = await readBody(request);
    const ready = await siapkan(request, id, body && typeof body === "object" && "topik" in body ? body.topik : undefined);
    if (!ready.ok) return ready.response;

    const tersimpan = await penjelasanTersimpan(ready.user.user_id, ready.materi, ready.topik);
    if (tersimpan) return NextResponse.json({ penjelasan: tersimpan }, { headers: NO_STORE });

    const limit = await checkRateLimit(rulesFor("penjelasan", request, String(ready.user.user_id)), { failClosed: true });
    if (!limit.allowed) return tooManyRequests(limit.retryAfter);

    const penjelasan = await buatPenjelasan(ready.user.user_id, ready.materi, ready.topik);
    return NextResponse.json({ penjelasan }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof PenjelasanTerkunciError) return jsonError(error.message, 403);
    if (error instanceof MateriAiError) return jsonError(error.message, 502);
    return serverError("Buat penjelasan error", error);
  }
}
