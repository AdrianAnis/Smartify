import { NextRequest, NextResponse } from "next/server";
import { readPdfFile } from "@/lib/ai/pdf-file";
import { extractPdfText } from "@/lib/ai/pdf-text";
import { SourceTextError } from "@/lib/ai/source-text";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { jsonError, requireKelasOwner, serverError } from "@/lib/kelas/access.server";
import { MateriAiError, susunTopik } from "@/lib/materi/ai.server";
import { MATERI_JUDUL_MAX } from "@/lib/materi/konten";
import { langgananGuru, materiGuru, simpanMateri } from "@/lib/materi/materi.server";
import { QuotaLimitError, runWithGenerationQuota } from "@/lib/subscription/quota.server";

export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

function batasPaket(error: string) {
  return NextResponse.json({ error, code: "SUBSCRIPTION_LIMIT" }, { status: 403 });
}

export async function GET(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;
    return NextResponse.json(await materiGuru(auth.user, auth.kelas.kelas_id), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError("Materi kelas error", error);
  }
}

export async function POST(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    const auth = await requireKelasOwner(request, id);
    if (!auth.ok) return auth.response;
    if (auth.kelas.is_archived) return jsonError("Kelas yang diarsipkan tidak menerima materi baru.", 409);

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return jsonError("Unggah materi dalam bentuk PDF.", 400);
    }

    const judul = String(formData.get("judul") ?? "").trim();
    if (!judul || judul.length > MATERI_JUDUL_MAX) return jsonError("Judul materi wajib diisi, maksimal 150 karakter.", 400);
    if (formData.get("tanpaDataPribadi") !== "ya") {
      return jsonError("Pastikan materi tidak berisi data pribadi siswa, lalu centang pernyataannya.", 400);
    }
    const pdf = await readPdfFile(formData.get("file"), "Pilih file PDF materi.");
    if ("error" in pdf) return jsonError(pdf.error, 400);

    const langganan = langgananGuru(auth.user);
    if (!langganan) return batasPaket("Paket belum aktif. Pilih paket Starter atau Pro untuk mengunggah materi.");
    const limit = await checkRateLimit(rulesFor("materi", request, String(auth.user.user_id)), { failClosed: true });
    if (!limit.allowed) return tooManyRequests(limit.retryAfter);

    let teks: string;
    try {
      teks = await extractPdfText(pdf.buffer);
    } catch (error) {
      if (error instanceof SourceTextError) return jsonError(error.message, 400);
      throw error;
    }

    const bagiTopik = () => susunTopik(judul, teks).then(({ topik, usage }) => ({ result: { topik, usage }, usage }));
    const { topik, usage } =
      langganan.plan.generatePerPeriod === null
        ? (await bagiTopik()).result
        : await runWithGenerationQuota(auth.user.user_id, 1, langganan, bagiTopik);
    const hasil = await simpanMateri({
      guruId: auth.user.user_id,
      kelas: auth.kelas,
      judul,
      namaFile: pdf.name,
      ukuran: pdf.size,
      teks,
      topik,
      usage,
    });
    if (hasil === "tidak_ditemukan") return jsonError("Kelas tidak ditemukan atau sudah diarsipkan.", 404);

    return NextResponse.json(await materiGuru(auth.user, auth.kelas.kelas_id), { status: 201 });
  } catch (error) {
    if (error instanceof QuotaLimitError) return batasPaket(error.message);
    if (error instanceof MateriAiError) return jsonError(error.message, 502);
    return serverError("Unggah materi error", error);
  }
}
