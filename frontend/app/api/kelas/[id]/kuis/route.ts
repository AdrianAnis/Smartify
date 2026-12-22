import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, readBody, requireKelasOwner, serverError } from "@/lib/kelas/access.server";
import { isUuid } from "@/lib/kelas/rules";
import { kuisKelasForGuru } from "@/lib/kelas/kelas.server";
import { supabaseServer } from "@/lib/supabase/server";

const kuisSchema = z.object({ kuisId: z.string().refine(isUuid) }).strict();

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;
    return NextResponse.json(await kuisKelasForGuru(auth.user.user_id, auth.kelas.kelas_id));
  } catch (error) {
    return serverError("Kuis kelas error", error);
  }
}

export async function POST(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;
    if (auth.kelas.is_archived) return jsonError("Kelas yang diarsipkan tidak menerima kuis baru.", 409);

    const parsed = kuisSchema.safeParse(await readBody(request));
    if (!parsed.success) return jsonError("Kuis tidak ditemukan.", 404);

    const { data, error } = await supabaseServer
      .from("kuis")
      .update({ kelas_id: auth.kelas.kelas_id })
      .eq("public_id", parsed.data.kuisId)
      .eq("guru_id", auth.user.user_id)
      .is("kelas_id", null)
      .is("parent_kuis_id", null)
      .eq("mode_jawaban", "digital")
      .in("status", ["draft", "published"])
      .select("kuis_id");
    if (error) throw error;
    if (!data?.length) {
      return jsonError("Kuis tidak bisa dipasang. Pilih kuis digital milik Anda yang belum dimulai.", 409);
    }
    return NextResponse.json(await kuisKelasForGuru(auth.user.user_id, auth.kelas.kelas_id));
  } catch (error) {
    return serverError("Pasang kuis kelas error", error);
  }
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;

    const parsed = kuisSchema.safeParse(await readBody(request));
    if (!parsed.success) return jsonError("Kuis tidak ditemukan.", 404);

    const { data, error } = await supabaseServer
      .from("kuis")
      .update({ kelas_id: null })
      .eq("public_id", parsed.data.kuisId)
      .eq("guru_id", auth.user.user_id)
      .eq("kelas_id", auth.kelas.kelas_id)
      .in("status", ["draft", "published"])
      .select("kuis_id");
    if (error) throw error;
    if (!data?.length) {
      return jsonError("Kuis yang sudah dimulai tetap tercatat di kelas agar rekap nilai tidak berubah.", 409);
    }
    return NextResponse.json(await kuisKelasForGuru(auth.user.user_id, auth.kelas.kelas_id));
  } catch (error) {
    return serverError("Lepas kuis kelas error", error);
  }
}
