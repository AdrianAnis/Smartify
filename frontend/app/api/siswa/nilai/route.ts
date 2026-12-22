import { NextRequest, NextResponse } from "next/server";
import { requireRole, serverError } from "@/lib/kelas/access.server";
import { nilaiPerMapel } from "@/lib/kelas/ringkasan-siswa";
import { kuisSemuaKelasSiswa } from "@/lib/kelas/siswa.server";
import type { NilaiSiswaResponse } from "@/lib/kelas/types";

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, "siswa");
  if (!auth.ok) return auth.response;

  try {
    const { kuis } = await kuisSemuaKelasSiswa(auth.user.user_id);
    const body: NilaiSiswaResponse = { mapel: nilaiPerMapel(kuis) };
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError("Nilai siswa error", error);
  }
}
