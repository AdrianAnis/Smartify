import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { requireFeature } from "@/lib/subscription/require-feature";
import { normalizeName } from "@/lib/classroom/names";
import {
  CONSENT_VERSION,
  MAX_PHOTO_BYTES,
  MAX_PHOTOS_PER_SHEET,
  MAX_SHEETS_PER_CHECK,
  PAPER_BUCKET,
} from "@/lib/paper/constants";
import { sniffImageType } from "@/lib/paper/grading";
import { buildPemeriksaanDetail, requirePemeriksaanOwner } from "@/lib/paper/pemeriksaan.server";

const EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/pemeriksaan/[pid]/lembar">) {
  try {
    const { pid } = await ctx.params;
    const owner = await requirePemeriksaanOwner(request, pid);
    if (!owner.ok) return owner.response;
    const { pemeriksaan, user } = owner;

    const feature = requireFeature(user, "paperCheck");
    if (!feature.ok) return feature.response;
    if (pemeriksaan.status === "disimpan") {
      return NextResponse.json({ error: "Hasil pemeriksaan ini sudah disimpan." }, { status: 409 });
    }

    const limit = await checkRateLimit(rulesFor("paperUpload", request, user.email));
    if (!limit.allowed) return tooManyRequests(limit.retryAfter);

    const formData = await request.formData();
    if (formData.get("setuju") !== "1") {
      return badRequest("Centang persetujuan pemrosesan foto sebelum mengunggah.");
    }

    const files = formData.getAll("foto").filter((value): value is File => value instanceof File && value.size > 0);
    if (files.length === 0) return badRequest("Pilih atau ambil minimal 1 foto lembar jawaban.");
    if (files.length > MAX_PHOTOS_PER_SHEET) {
      return badRequest(`Satu lembar maksimal ${MAX_PHOTOS_PER_SHEET} foto.`);
    }
    if (files.some((file) => file.size > MAX_PHOTO_BYTES)) {
      return badRequest("Ukuran setiap foto maksimal 5 MB. Ambil ulang dengan resolusi lebih kecil.");
    }

    const siswaRaw = String(formData.get("siswa") ?? "").trim();
    const siswa = siswaRaw
      ? pemeriksaan.daftar_siswa.find((nama) => normalizeName(nama) === normalizeName(siswaRaw)) ?? null
      : null;
    if (siswaRaw && !siswa) return badRequest("Nama siswa tidak ada di daftar. Tambahkan dulu di langkah 1.");

    const photos = await Promise.all(
      files.map(async (file) => {
        const bytes = new Uint8Array(await file.arrayBuffer());
        return { bytes, type: sniffImageType(bytes) };
      }),
    );
    if (photos.some((photo) => photo.type === null)) {
      return badRequest("Foto harus berformat JPG, PNG, atau WEBP.");
    }

    const { count } = await supabaseServer
      .from("lembar_jawaban")
      .select("lembar_id", { count: "exact", head: true })
      .eq("pemeriksaan_id", pemeriksaan.pemeriksaan_id);
    if ((count ?? 0) >= MAX_SHEETS_PER_CHECK) {
      return badRequest(`Satu pemeriksaan maksimal ${MAX_SHEETS_PER_CHECK} lembar.`);
    }

    const { data: consent } = await supabaseServer
      .from("persetujuan_pemrosesan")
      .select("persetujuan_id")
      .eq("pemeriksaan_id", pemeriksaan.pemeriksaan_id)
      .eq("user_id", user.user_id)
      .eq("versi_teks", CONSENT_VERSION)
      .limit(1)
      .maybeSingle();
    if (!consent) {
      const { error: consentError } = await supabaseServer.from("persetujuan_pemrosesan").insert({
        user_id: user.user_id,
        pemeriksaan_id: pemeriksaan.pemeriksaan_id,
        versi_teks: CONSENT_VERSION,
      });
      if (consentError) throw consentError;
    }

    const { data: sheet, error: sheetError } = await supabaseServer
      .from("lembar_jawaban")
      .insert({ pemeriksaan_id: pemeriksaan.pemeriksaan_id, siswa_nama: siswa })
      .select("lembar_id, public_id")
      .single();
    if (sheetError) throw sheetError;

    const paths: string[] = [];
    try {
      for (const [index, photo] of photos.entries()) {
        const type = photo.type as keyof typeof EXTENSIONS;
        const path = `${user.user_id}/${pemeriksaan.public_id}/${sheet.public_id}/${index + 1}.${EXTENSIONS[type]}`;
        const { error } = await supabaseServer.storage
          .from(PAPER_BUCKET)
          .upload(path, photo.bytes, { contentType: type, upsert: false });
        if (error) throw error;
        paths.push(path);
      }
      const { error } = await supabaseServer
        .from("lembar_jawaban")
        .update({ storage_paths: paths })
        .eq("lembar_id", sheet.lembar_id);
      if (error) throw error;
    } catch (error) {
      if (paths.length > 0) await supabaseServer.storage.from(PAPER_BUCKET).remove(paths);
      await supabaseServer.from("lembar_jawaban").delete().eq("lembar_id", sheet.lembar_id);
      throw error;
    }

    if (pemeriksaan.status === "ditinjau") {
      await supabaseServer
        .from("pemeriksaan_kertas")
        .update({ status: "disiapkan", diperbarui_at: new Date().toISOString() })
        .eq("pemeriksaan_id", pemeriksaan.pemeriksaan_id);
      pemeriksaan.status = "disiapkan";
    }

    return NextResponse.json({ detail: await buildPemeriksaanDetail(pemeriksaan) });
  } catch (error) {
    console.error("Upload sheet error:", error);
    return NextResponse.json({ error: "Foto belum berhasil diunggah. Periksa koneksi, lalu coba lagi." }, { status: 500 });
  }
}
