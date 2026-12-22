import { NextRequest, NextResponse } from "next/server";
import { jsonError, requireKelasOwner, serverError } from "@/lib/kelas/access.server";
import { gantiKodeGabung } from "@/lib/kelas/kelas.server";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;
    if (auth.kelas.is_archived) return jsonError("Kelas yang diarsipkan tidak menerima anggota baru.", 409);

    const kode = await gantiKodeGabung(auth.kelas.kelas_id);
    if (!kode) return jsonError("Kode kelas gagal dibuat. Coba lagi.", 503);
    return NextResponse.json({ kode });
  } catch (error) {
    return serverError("Ganti kode kelas error", error);
  }
}
