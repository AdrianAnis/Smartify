import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth/auth-service";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { jsonError, serverError } from "@/lib/kelas/access.server";
import { cekFileFoto } from "@/lib/profil/foto";
import { FotoTidakValidError, hapusFoto, simpanFoto } from "@/lib/profil/foto.server";

const SESI_HABIS = "Sesi Anda sudah berakhir. Silakan masuk lagi.";

export async function POST(request: NextRequest) {
  const user = await getUserFromRequest(request);
  if (!user) return jsonError(SESI_HABIS, 401);

  const limit = await checkRateLimit(rulesFor("foto", request, String(user.user_id)), { failClosed: true });
  if (!limit.allowed) return tooManyRequests(limit.retryAfter);

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return jsonError("Kirim foto sebagai unggahan file.", 400);
  }
  if (!(file instanceof File)) return jsonError("Pilih foto terlebih dahulu.", 400);
  const masalah = cekFileFoto(file);
  if (masalah) return jsonError(masalah, 400);

  try {
    const avatarUrl = await simpanFoto(user.user_id, Buffer.from(await file.arrayBuffer()));
    return NextResponse.json({ avatarUrl });
  } catch (error) {
    if (error instanceof FotoTidakValidError) return jsonError("Foto tidak bisa dibaca. Pilih foto JPG, PNG, atau WebP lain.", 400);
    return serverError("Simpan foto profil error", error);
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getUserFromRequest(request);
  if (!user) return jsonError(SESI_HABIS, 401);
  try {
    await hapusFoto(user.user_id);
    return NextResponse.json({ avatarUrl: null });
  } catch (error) {
    return serverError("Hapus foto profil error", error);
  }
}
