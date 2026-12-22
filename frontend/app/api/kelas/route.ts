import { NextRequest, NextResponse } from "next/server";
import { jsonError, kelasLimitFor, readBody, requireRole, serverError } from "@/lib/kelas/access.server";
import { buatKelas, listKelasForGuru } from "@/lib/kelas/kelas.server";
import { firstIssueMessage, kelasInputSchema } from "@/lib/kelas/rules";
import type { KelasListResponse } from "@/lib/kelas/types";

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, "guru");
  if (!auth.ok) return auth.response;

  try {
    const limit = kelasLimitFor(auth.user);
    const body: KelasListResponse = {
      kelas: await listKelasForGuru(auth.user.user_id),
      batasKelas: limit === "tanpa_paket" ? 0 : limit,
      punyaPaket: limit !== "tanpa_paket",
    };
    return NextResponse.json(body);
  } catch (error) {
    return serverError("List kelas error", error);
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireRole(request, "guru");
  if (!auth.ok) return auth.response;

  const parsed = kelasInputSchema.safeParse(await readBody(request));
  if (!parsed.success) return jsonError(firstIssueMessage(parsed.error), 400);

  const limit = kelasLimitFor(auth.user);
  if (limit === "tanpa_paket") {
    return jsonError("Membuat kelas membutuhkan paket aktif. Buka halaman Paket untuk berlangganan.", 403);
  }

  try {
    const result = await buatKelas(auth.user.user_id, parsed.data, limit);
    if (result.ok) return NextResponse.json({ id: result.publicId }, { status: 201 });
    if (result.reason === "batas_tercapai") {
      return jsonError(`Paket Anda memuat paling banyak ${limit} kelas aktif. Arsipkan kelas lama atau naikkan paket.`, 403);
    }
    if (result.reason === "bukan_guru") return jsonError("Akun Anda tidak punya akses ke fitur ini.", 403);
    return jsonError("Kode kelas gagal dibuat. Coba lagi.", 503);
  } catch (error) {
    return serverError("Buat kelas error", error);
  }
}
