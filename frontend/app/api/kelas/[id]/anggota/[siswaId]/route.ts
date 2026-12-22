import { NextRequest, NextResponse } from "next/server";
import { jsonError, readBody, requireKelasOwner, serverError } from "@/lib/kelas/access.server";
import { lepasDariKuisBerjalan } from "@/lib/kelas/kelas.server";
import { anggotaActionSchema } from "@/lib/kelas/rules";
import { parseId } from "@/lib/quiz/quiz-owner";
import { supabaseServer } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ id: string; siswaId: string }> };

const NOT_FOUND = "Siswa tidak ditemukan di kelas ini.";

const RPC_ERRORS: Record<string, [string, number]> = {
  tidak_ditemukan: [NOT_FOUND, 404],
  diarsipkan: ["Kelas yang diarsipkan tidak menerima anggota baru.", 409],
  keluar_sendiri: ["Siswa ini keluar atas kemauannya sendiri. Ia bisa kembali dengan kode kelas.", 409],
  penuh: ["Kelas sudah penuh. Naikkan kapasitas atau keluarkan anggota lain lebih dulu.", 409],
};

async function changeStatus(kelasId: number, siswaId: number, from: string, to: string) {
  const { data, error } = await supabaseServer
    .from("kelas_anggota")
    .update({ status: to })
    .eq("kelas_id", kelasId)
    .eq("siswa_id", siswaId)
    .eq("status", from)
    .select("siswa_id");
  if (error) throw error;
  return Boolean(data?.length);
}

async function callRpc(fn: "pulihkan_anggota" | "terima_permintaan", guruId: number, kelasId: number, siswaId: number) {
  const { data, error } = await supabaseServer.rpc(fn, { p_guru_id: guruId, p_kelas_id: kelasId, p_siswa_id: siswaId });
  if (error) throw error;
  return typeof data === "string" ? RPC_ERRORS[data] : undefined;
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  const { id, siswaId: rawSiswaId } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;

    const siswaId = parseId(rawSiswaId);
    if (!siswaId) return jsonError(NOT_FOUND, 404);

    const parsed = anggotaActionSchema.safeParse(await readBody(request));
    if (!parsed.success) return jsonError("Data yang dikirim belum sesuai.", 400);
    const kelasId = auth.kelas.kelas_id;

    switch (parsed.data.aksi) {
      case "keluarkan": {
        if (!(await changeStatus(kelasId, siswaId, "aktif", "dikeluarkan"))) return jsonError(NOT_FOUND, 404);
        await lepasDariKuisBerjalan(kelasId, siswaId);
        return NextResponse.json({ status: "dikeluarkan" });
      }
      case "tolak": {
        if (!(await changeStatus(kelasId, siswaId, "menunggu", "ditolak"))) return jsonError("Permintaan ini sudah tidak ada.", 404);
        return NextResponse.json({ status: "ditolak" });
      }
      case "terima": {
        const failure = await callRpc("terima_permintaan", auth.user.user_id, kelasId, siswaId);
        if (failure) return jsonError(failure[0] === NOT_FOUND ? "Permintaan ini sudah tidak ada." : failure[0], failure[1]);
        return NextResponse.json({ status: "aktif" });
      }
      case "pulihkan": {
        const failure = await callRpc("pulihkan_anggota", auth.user.user_id, kelasId, siswaId);
        if (failure) return jsonError(failure[0], failure[1]);
        return NextResponse.json({ status: "aktif" });
      }
    }
  } catch (error) {
    return serverError("Ubah anggota error", error);
  }
}
