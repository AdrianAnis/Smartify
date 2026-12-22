import { NextRequest, NextResponse } from "next/server";
import { requireRole, serverError } from "@/lib/kelas/access.server";
import { listKelasForSiswa, listPermintaanSiswa } from "@/lib/kelas/siswa.server";

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, "siswa");
  if (!auth.ok) return auth.response;

  try {
    const [kelas, permintaan] = await Promise.all([listKelasForSiswa(auth.user.user_id), listPermintaanSiswa(auth.user.user_id)]);
    const response = NextResponse.json({ kelas, permintaan });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return serverError("Kelas siswa error", error);
  }
}
