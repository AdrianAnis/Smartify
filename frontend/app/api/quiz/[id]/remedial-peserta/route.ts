import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { requireQuizOwner } from "@/lib/quiz/quiz-owner";
import { dedupeNames, normalizeName } from "@/lib/classroom/names";
import { addToRoster, listRoster } from "@/lib/remedial/data.server";

const EDITABLE_STATUSES = ["draft", "published", "waiting"];

const bodySchema = z.object({
  nama: z.array(z.string().trim().min(2).max(50)).min(1).max(50),
});

async function loadCandidates(parentKuisId: number, roster: string[]) {
  const { data, error } = await supabaseServer.from("peserta_kuis").select("nama").eq("kuis_id", parentKuisId);
  if (error) throw error;
  const taken = new Set(roster.map(normalizeName));
  return dedupeNames((data ?? []).map((row) => row.nama as string))
    .filter((nama) => !taken.has(normalizeName(nama)))
    .sort((a, b) => a.localeCompare(b));
}

export async function GET(request: NextRequest, ctx: RouteContext<"/api/quiz/[id]/remedial-peserta">) {
  try {
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;
    const { kuis } = owner;
    if (kuis.parent_kuis_id === null) {
      return NextResponse.json({ error: "Kuis ini bukan kuis remedial." }, { status: 404 });
    }

    const peserta = await listRoster(kuis.kuis_id);
    return NextResponse.json({
      peserta,
      kandidat: await loadCandidates(kuis.parent_kuis_id, peserta),
      bisaDiubah: EDITABLE_STATUSES.includes(kuis.status),
    });
  } catch (error) {
    console.error("List remedial roster error:", error);
    return NextResponse.json({ error: "Daftar siswa remedial belum bisa dimuat." }, { status: 500 });
  }
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/quiz/[id]/remedial-peserta">) {
  try {
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;
    const { kuis } = owner;
    if (kuis.parent_kuis_id === null) {
      return NextResponse.json({ error: "Kuis ini bukan kuis remedial." }, { status: 404 });
    }
    if (!EDITABLE_STATUSES.includes(kuis.status)) {
      return NextResponse.json(
        { error: "Kuis remedial sudah dimulai, jadi daftar siswa tidak bisa ditambah lagi." },
        { status: 409 },
      );
    }

    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Pilih minimal 1 siswa untuk ditambahkan." }, { status: 400 });
    }

    const roster = await listRoster(kuis.kuis_id);
    const kandidat = new Set((await loadCandidates(kuis.parent_kuis_id, roster)).map(normalizeName));
    const names = dedupeNames(parsed.data.nama);
    if (names.some((nama) => !kandidat.has(normalizeName(nama)))) {
      return NextResponse.json(
        { error: "Siswa yang ditambahkan harus berasal dari daftar kuis asal." },
        { status: 400 },
      );
    }

    await addToRoster(kuis.kuis_id, names);
    return NextResponse.json({ peserta: await listRoster(kuis.kuis_id) });
  } catch (error) {
    console.error("Add remedial roster error:", error);
    return NextResponse.json({ error: "Siswa belum berhasil ditambahkan. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
