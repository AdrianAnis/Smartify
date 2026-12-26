import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { requireQuizOwner } from "@/lib/quiz/quiz-owner";
import { loadQuestions } from "@/lib/quiz/questions";
import { dedupeNames } from "@/lib/classroom/names";
import { requireFeature } from "@/lib/subscription/require-feature";
import { MAX_STUDENTS_PER_CHECK } from "@/lib/paper/constants";
import {
  buildPemeriksaanDetail,
  findOpenPemeriksaan,
  findPemeriksaan,
  rejectIfPaperCheckDisabled,
} from "@/lib/paper/pemeriksaan.server";
import { describeSheetQuota } from "@/lib/paper/quota.server";

const bodySchema = z.object({
  soalDipilih: z.array(z.string().uuid()).min(1).max(60),
  siswa: z.array(z.string().trim().min(2).max(50)).min(1).max(MAX_STUDENTS_PER_CHECK),
});

export async function GET(request: NextRequest, ctx: RouteContext<"/api/quiz/[id]/pemeriksaan">) {
  try {
    const disabled = rejectIfPaperCheckDisabled();
    if (disabled) return disabled;
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;
    if (owner.kuis.mode_jawaban !== "kertas") {
      return NextResponse.json({ error: "Pemeriksaan kertas hanya untuk kuis yang dijawab di kertas." }, { status: 409 });
    }

    const [pemeriksaan, soal, kuota] = await Promise.all([
      findOpenPemeriksaan(owner.kuis.kuis_id),
      loadQuestions(owner.kuis.kuis_id),
      describeSheetQuota(owner.user),
    ]);

    return NextResponse.json({
      kuis: { id: owner.kuis.public_id, judul: owner.kuis.judul, kkm: owner.kuis.kkm, status: owner.kuis.status },
      soal: soal.map((item) => ({ id: item.public_id, nomor: item.urutan, teks: item.teks_soal, tipe: item.tipe_soal })),
      detail: pemeriksaan ? await buildPemeriksaanDetail(pemeriksaan) : null,
      kuota,
    });
  } catch (error) {
    console.error("Load paper check error:", error);
    return NextResponse.json({ error: "Data pemeriksaan belum bisa dimuat. Coba lagi sebentar lagi." }, { status: 500 });
  }
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/quiz/[id]/pemeriksaan">) {
  try {
    const disabled = rejectIfPaperCheckDisabled();
    if (disabled) return disabled;
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;
    const { kuis, user } = owner;
    if (kuis.guru_id !== user.user_id) {
      return NextResponse.json({ error: "Kuis tidak ditemukan" }, { status: 404 });
    }

    const feature = requireFeature(user, "paperCheck");
    if (!feature.ok) return feature.response;
    if (kuis.mode_jawaban !== "kertas") {
      return NextResponse.json({ error: "Pemeriksaan kertas hanya untuk kuis yang dijawab di kertas." }, { status: 409 });
    }

    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: `Pilih minimal 1 soal dan isi minimal 1 nama siswa (maksimal ${MAX_STUDENTS_PER_CHECK}).` },
        { status: 400 },
      );
    }

    const soal = await loadQuestions(kuis.kuis_id);
    const soalByPublicId = new Map(soal.map((item) => [item.public_id, item.soal_id]));
    if (parsed.data.soalDipilih.some((publicId) => !soalByPublicId.has(publicId))) {
      return NextResponse.json({ error: "Ada soal yang tidak termasuk kuis ini. Muat ulang halaman." }, { status: 400 });
    }
    const soalDipilih = parsed.data.soalDipilih.map((publicId) => soalByPublicId.get(publicId) as number);
    const daftarSiswa = dedupeNames(parsed.data.siswa);
    const now = new Date().toISOString();

    const existing = await findOpenPemeriksaan(kuis.kuis_id);
    const sameSoal =
      existing !== null &&
      existing.soal_dipilih.length === soalDipilih.length &&
      soalDipilih.every((soalId) => existing.soal_dipilih.includes(soalId));
    if (existing && existing.status !== "disiapkan" && !sameSoal) {
      return NextResponse.json(
        { error: "Lembar sudah mulai diperiksa, jadi pilihan soal tidak bisa diubah lagi." },
        { status: 409 },
      );
    }

    const { data, error } = existing
      ? await supabaseServer
          .from("pemeriksaan_kertas")
          .update({ soal_dipilih: soalDipilih, daftar_siswa: daftarSiswa, diperbarui_at: now })
          .eq("pemeriksaan_id", existing.pemeriksaan_id)
          .select("public_id")
          .single()
      : await supabaseServer
          .from("pemeriksaan_kertas")
          .insert({ kuis_id: kuis.kuis_id, guru_id: user.user_id, soal_dipilih: soalDipilih, daftar_siswa: daftarSiswa })
          .select("public_id")
          .single();
    if (error) throw error;

    const pemeriksaan = await findPemeriksaan(data.public_id);
    if (!pemeriksaan) throw new Error("Pemeriksaan hilang setelah disimpan");
    return NextResponse.json({ detail: await buildPemeriksaanDetail(pemeriksaan) });
  } catch (error) {
    console.error("Save paper check setup error:", error);
    return NextResponse.json({ error: "Pengaturan pemeriksaan belum tersimpan. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
