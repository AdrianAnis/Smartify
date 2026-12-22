import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth/auth-service";
import { jsonError, serverError } from "@/lib/kelas/access.server";
import { FOTO_PROFIL_PATH, bacaFotoInternal } from "@/lib/profil/foto";
import { bolehLihatFoto, unduhFoto } from "@/lib/profil/foto.server";

type Ctx = { params: Promise<{ userId: string; file: string }> };

export async function GET(request: NextRequest, ctx: Ctx) {
  const { userId, file } = await ctx.params;
  const foto = bacaFotoInternal(`${FOTO_PROFIL_PATH}/${userId}/${file}`);
  if (!foto) return jsonError("Foto tidak ditemukan.", 404);

  const user = await getUserFromRequest(request);
  if (!user) return jsonError("Sesi Anda sudah berakhir. Silakan masuk lagi.", 401);

  try {
    if (!(await bolehLihatFoto(user.user_id, Number(foto.ownerId)))) return jsonError("Foto tidak ditemukan.", 404);
    const etag = `"${foto.ownerId}-${foto.file}"`;
    const cacheHeaders = { "Cache-Control": "private, no-cache", ETag: etag };
    if (request.headers.get("if-none-match") === etag) return new NextResponse(null, { status: 304, headers: cacheHeaders });
    const bytes = await unduhFoto(foto.ownerId, foto.file);
    if (!bytes) return jsonError("Foto tidak ditemukan.", 404);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        ...cacheHeaders,
        "Content-Type": "image/webp",
        "Content-Disposition": "inline",
      },
    });
  } catch (error) {
    return serverError("Foto profil error", error);
  }
}
