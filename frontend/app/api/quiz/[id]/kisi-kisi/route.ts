import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { requireQuizOwner } from "@/lib/quiz/quiz-owner";
import { loadQuestions } from "@/lib/quiz/questions";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { requireFeature } from "@/lib/subscription/require-feature";
import { QuotaLimitError, runWithGenerationQuota } from "@/lib/subscription/quota.server";
import { KISI_FORMATS, parseKisiIsi } from "@/lib/kisi-kisi/table";
import { KisiKisiError, generateKisiKisi } from "@/lib/kisi-kisi/generate";

export const maxDuration = 60;

const bodySchema = z.object({
  format: z.enum(KISI_FORMATS),
  indikatorPerTopik: z.number().int().min(1).max(3),
});

interface KisiRow {
  public_id: string;
  format: string;
  indikator_per_topik: number;
  isi: unknown;
  dibuat_at: string;
}

function toKisiResponse(row: KisiRow) {
  return {
    id: row.public_id,
    format: row.format,
    indikatorPerTopik: row.indikator_per_topik,
    isi: parseKisiIsi(row.isi),
    dibuatAt: row.dibuat_at,
  };
}

export async function GET(request: NextRequest, ctx: RouteContext<"/api/quiz/[id]/kisi-kisi">) {
  try {
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;

    const { data, error } = await supabaseServer
      .from("kisi_kisi")
      .select("public_id, format, indikator_per_topik, isi, dibuat_at")
      .eq("kuis_id", owner.kuis.kuis_id)
      .order("dibuat_at", { ascending: false })
      .limit(20);
    if (error) throw error;

    return NextResponse.json({ kisiKisi: (data as KisiRow[]).map(toKisiResponse) });
  } catch (error) {
    console.error("List kisi-kisi error:", error);
    return NextResponse.json({ error: "Riwayat kisi-kisi belum bisa dimuat. Coba lagi sebentar lagi." }, { status: 500 });
  }
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/quiz/[id]/kisi-kisi">) {
  try {
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;

    const feature = requireFeature(owner.user, "kisiKisi");
    if (!feature.ok) return feature.response;

    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Pilih format kisi-kisi dan jumlah indikator 1 sampai 3." }, { status: 400 });
    }

    const soal = await loadQuestions(owner.kuis.kuis_id);
    if (soal.length === 0) {
      return NextResponse.json({ error: "Kuis ini belum punya soal, jadi kisi-kisi belum bisa dibuat." }, { status: 409 });
    }

    const limit = await checkRateLimit(rulesFor("aiFeature", request, owner.user.email));
    if (!limit.allowed) return tooManyRequests(limit.retryAfter);

    const kisi = await runWithGenerationQuota(owner.user.user_id, soal.length, feature.subscription, async () => {
      const { isi, usage } = await generateKisiKisi({
        judul: owner.kuis.judul,
        indikatorPerTopik: parsed.data.indikatorPerTopik,
        questions: soal.map((item) => ({
          nomor: item.urutan,
          teks: item.teks_soal,
          tipe: item.tipe_soal,
          topik: item.topik,
          kunci: item.kunci_jawaban?.jawaban_text ?? "",
        })),
      });

      const { data, error } = await supabaseServer
        .from("kisi_kisi")
        .insert({
          kuis_id: owner.kuis.kuis_id,
          format: parsed.data.format,
          indikator_per_topik: parsed.data.indikatorPerTopik,
          isi,
        })
        .select("public_id, format, indikator_per_topik, isi, dibuat_at")
        .single();
      if (error) throw error;

      return { result: toKisiResponse(data as KisiRow), usage };
    });

    return NextResponse.json({ kisi });
  } catch (error) {
    if (error instanceof QuotaLimitError) {
      return NextResponse.json({ error: error.message, code: "SUBSCRIPTION_LIMIT" }, { status: 403 });
    }
    if (error instanceof KisiKisiError) return NextResponse.json({ error: error.message }, { status: 502 });
    console.error("Generate kisi-kisi error:", error);
    return NextResponse.json({ error: "Kisi-kisi belum berhasil dibuat. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
