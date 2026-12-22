import { NextRequest, NextResponse } from "next/server";
import { KELAS_COLUMNS, jsonError, readBody, requireKelasOwner, serverError, type KelasRow } from "@/lib/kelas/access.server";
import { aturKapasitas, summarizeKelas } from "@/lib/kelas/kelas.server";
import { firstIssueMessage, kelasUpdateSchema } from "@/lib/kelas/rules";
import { supabaseServer } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;
    return NextResponse.json({ kelas: await summarizeKelas(auth.kelas) });
  } catch (error) {
    return serverError("Detail kelas error", error);
  }
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;

    const parsed = kelasUpdateSchema.safeParse(await readBody(request));
    if (!parsed.success) return jsonError(firstIssueMessage(parsed.error), 400);
    if (Object.keys(parsed.data).length === 0) return jsonError("Tidak ada perubahan yang dikirim.", 400);

    const { max_siswa: maxSiswa, ...fields } = parsed.data;
    if (maxSiswa !== undefined) {
      const kapasitas = await aturKapasitas(auth.user.user_id, auth.kelas.kelas_id, maxSiswa);
      if (!kapasitas.ok && kapasitas.reason === "di_bawah_anggota") {
        return jsonError(`Kapasitas tidak boleh kurang dari jumlah siswa aktif saat ini (${kapasitas.jumlahAktif} siswa).`, 409);
      }
      if (!kapasitas.ok) return jsonError("Kelas tidak ditemukan.", 404);
    }

    const changes = {
      ...fields,
      ...(fields.mata_pelajaran === "" ? { mata_pelajaran: null } : {}),
    };

    const { data, error } =
      Object.keys(changes).length > 0
        ? await supabaseServer
            .from("kelas")
            .update(changes)
            .eq("kelas_id", auth.kelas.kelas_id)
            .eq("guru_id", auth.user.user_id)
            .select(KELAS_COLUMNS)
            .single()
        : await supabaseServer.from("kelas").select(KELAS_COLUMNS).eq("kelas_id", auth.kelas.kelas_id).single();
    if (error) throw error;
    return NextResponse.json({ kelas: await summarizeKelas(data as KelasRow) });
  } catch (error) {
    return serverError("Ubah kelas error", error);
  }
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;

    const { data, error } = await supabaseServer.rpc("hapus_kelas", {
      p_guru_id: auth.user.user_id,
      p_kelas_id: auth.kelas.kelas_id,
    });
    if (error) throw error;
    if (data === "kuis_berjalan") return jsonError("Ada kuis kelas yang sedang berjalan. Akhiri kuis itu dulu, lalu hapus kelas.", 409);
    if (data !== "dihapus") return jsonError("Kelas tidak ditemukan.", 404);
    return NextResponse.json({ status: "dihapus" });
  } catch (error) {
    return serverError("Hapus kelas error", error);
  }
}
