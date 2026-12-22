import { NextRequest, NextResponse } from "next/server";
import { requireRole, serverError } from "@/lib/kelas/access.server";
import { berandaSiswa } from "@/lib/kelas/siswa.server";

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, "siswa");
  if (!auth.ok) return auth.response;

  try {
    return NextResponse.json(await berandaSiswa(auth.user.user_id), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError("Beranda siswa error", error);
  }
}
