import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { normalizeName } from "@/lib/classroom/names";
import {
  buildPemeriksaanDetail,
  deleteSheetPhotos,
  requirePemeriksaanOwner,
  type Pemeriksaan,
} from "@/lib/paper/pemeriksaan.server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const bodySchema = z.object({
  siswa: z.string().trim().min(2).max(50).nullable().optional(),
  nomor: z
    .array(z.object({ soalId: z.string().uuid(), status: z.enum(["benar", "salah"]) }))
    .max(60)
    .optional(),
});

async function findSheet(pemeriksaan: Pemeriksaan, publicId: string) {
  if (!UUID_RE.test(publicId)) return null;
  const { data } = await supabaseServer
    .from("lembar_jawaban")
    .select("lembar_id, status, storage_paths")
    .eq("pemeriksaan_id", pemeriksaan.pemeriksaan_id)
    .eq("public_id", publicId)
    .maybeSingle();
  return data as { lembar_id: number; status: string; storage_paths: string[] } | null;
}

function notFound() {
  return NextResponse.json({ error: "Lembar tidak ditemukan" }, { status: 404 });
}

function alreadySaved() {
  return NextResponse.json({ error: "Hasil pemeriksaan ini sudah disimpan." }, { status: 409 });
}

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/pemeriksaan/[pid]/lembar/[lid]">) {
  try {
    const { pid, lid } = await ctx.params;
    const owner = await requirePemeriksaanOwner(request, pid);
    if (!owner.ok) return owner.response;
    const { pemeriksaan } = owner;
    if (pemeriksaan.status === "disimpan") return alreadySaved();

    const sheet = await findSheet(pemeriksaan, lid);
    if (!sheet) return notFound();

    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Perubahan tidak valid. Muat ulang halaman." }, { status: 400 });

    if (parsed.data.siswa !== undefined) {
      const siswa = parsed.data.siswa
        ? pemeriksaan.daftar_siswa.find((nama) => normalizeName(nama) === normalizeName(parsed.data.siswa ?? ""))
        : null;
      if (parsed.data.siswa && !siswa) {
        return NextResponse.json({ error: "Nama siswa tidak ada di daftar. Tambahkan dulu di langkah 1." }, { status: 400 });
      }
      const { error } = await supabaseServer
        .from("lembar_jawaban")
        .update({ siswa_nama: siswa ?? null })
        .eq("lembar_id", sheet.lembar_id);
      if (error) throw error;
    }

    if (parsed.data.nomor && parsed.data.nomor.length > 0) {
      if (sheet.status !== "selesai") {
        return NextResponse.json({ error: "Nilai per nomor bisa diubah setelah lembar selesai diperiksa." }, { status: 409 });
      }
      const { data: soalRows, error: soalError } = await supabaseServer
        .from("soal")
        .select("soal_id, public_id")
        .eq("kuis_id", pemeriksaan.kuis_id)
        .in("public_id", parsed.data.nomor.map((item) => item.soalId));
      if (soalError) throw soalError;
      const soalIdByPublic = new Map((soalRows ?? []).map((row) => [row.public_id as string, row.soal_id as number]));

      for (const item of parsed.data.nomor) {
        const soalId = soalIdByPublic.get(item.soalId);
        if (!soalId) continue;
        const { error } = await supabaseServer
          .from("lembar_nomor")
          .update({ status: item.status, diubah_guru: true, keterangan: "Diputuskan guru" })
          .eq("lembar_id", sheet.lembar_id)
          .eq("soal_id", soalId);
        if (error) throw error;
      }
    }

    return NextResponse.json({ detail: await buildPemeriksaanDetail(pemeriksaan) });
  } catch (error) {
    console.error("Update sheet error:", error);
    return NextResponse.json({ error: "Perubahan belum tersimpan. Coba lagi sebentar lagi." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/pemeriksaan/[pid]/lembar/[lid]">) {
  try {
    const { pid, lid } = await ctx.params;
    const owner = await requirePemeriksaanOwner(request, pid);
    if (!owner.ok) return owner.response;
    const { pemeriksaan } = owner;
    if (pemeriksaan.status === "disimpan") return alreadySaved();

    const sheet = await findSheet(pemeriksaan, lid);
    if (!sheet) return notFound();
    if (sheet.status === "diproses") {
      return NextResponse.json({ error: "Lembar sedang diperiksa. Tunggu sampai selesai, lalu hapus." }, { status: 409 });
    }

    await deleteSheetPhotos([sheet], "guru menghapus lembar");
    const { error } = await supabaseServer.from("lembar_jawaban").delete().eq("lembar_id", sheet.lembar_id);
    if (error) throw error;

    return NextResponse.json({ detail: await buildPemeriksaanDetail(pemeriksaan) });
  } catch (error) {
    console.error("Delete sheet error:", error);
    return NextResponse.json({ error: "Lembar belum berhasil dihapus. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
