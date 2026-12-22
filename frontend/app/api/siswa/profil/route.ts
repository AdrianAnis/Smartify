import { NextRequest, NextResponse } from "next/server";
import { jsonError, readBody, requireRole, serverError } from "@/lib/kelas/access.server";
import { profilInputSchema } from "@/lib/kelas/profil";
import { computeProfilKey } from "@/lib/kelas/profil-key.server";
import { firstIssueMessage } from "@/lib/kelas/rules";
import { supabaseServer } from "@/lib/supabase/server";

const PROFIL_COLUMNS = "hobi, mapel_favorit, tentang_diri, tingkat_bacaan, updated_at";

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, "siswa");
  if (!auth.ok) return auth.response;

  try {
    const { data, error } = await supabaseServer
      .from("profil_belajar")
      .select(PROFIL_COLUMNS)
      .eq("siswa_id", auth.user.user_id)
      .maybeSingle();
    if (error) throw error;
    return NextResponse.json({ profil: data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError("Baca profil error", error);
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireRole(request, "siswa");
  if (!auth.ok) return auth.response;

  const parsed = profilInputSchema.safeParse(await readBody(request));
  if (!parsed.success) return jsonError(firstIssueMessage(parsed.error), 400);

  const profil = parsed.data;
  try {
    const { data, error } = await supabaseServer
      .from("profil_belajar")
      .upsert(
        {
          siswa_id: auth.user.user_id,
          hobi: profil.hobi,
          mapel_favorit: profil.mapel_favorit,
          tentang_diri: profil.tentang_diri || null,
          tingkat_bacaan: profil.tingkat_bacaan,
          profil_key: computeProfilKey(profil),
        },
        { onConflict: "siswa_id" },
      )
      .select(PROFIL_COLUMNS)
      .single();
    if (error) throw error;
    return NextResponse.json({ profil: data });
  } catch (error) {
    return serverError("Simpan profil error", error);
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireRole(request, "siswa");
  if (!auth.ok) return auth.response;

  try {
    const { error } = await supabaseServer.from("profil_belajar").delete().eq("siswa_id", auth.user.user_id);
    if (error) throw error;
    return NextResponse.json({ profil: null });
  } catch (error) {
    return serverError("Hapus profil error", error);
  }
}
