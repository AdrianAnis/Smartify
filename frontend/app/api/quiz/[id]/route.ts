import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { requireQuizOwner } from "@/lib/quiz/quiz-owner";
import { loadQuestions } from "@/lib/quiz/questions";
import { QUIZ_TITLE_MAX_LENGTH } from "@/lib/quiz/editable";

const UNDELETABLE_STATUSES = ["waiting", "ongoing"];

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/quiz/[id]">,
) {
  try {
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;
    const soal = await loadQuestions(owner.kuis.kuis_id);

    return NextResponse.json({
      kuis: {
        ...owner.kuis,
        kuis_id: undefined,
        guru_id: undefined,
        parent_kuis_id: undefined,
        is_remedial: owner.kuis.parent_kuis_id !== null,
      },
      soal,
      pembuat: owner.user.nama,
    });
  } catch (error) {
    console.error("Get quiz error:", error);
    return NextResponse.json({ error: "Gagal memuat kuis" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/quiz/[id]">,
) {
  try {
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;

    const body: unknown = await request.json().catch(() => null);
    const judul =
      typeof body === "object" && body !== null && "judul" in body && typeof body.judul === "string"
        ? body.judul.trim()
        : "";
    if (!judul || judul.length > QUIZ_TITLE_MAX_LENGTH) {
      return NextResponse.json(
        { error: `Judul kuis wajib diisi, maksimal ${QUIZ_TITLE_MAX_LENGTH} karakter.` },
        { status: 400 },
      );
    }

    const { error } = await supabaseServer
      .from("kuis")
      .update({ judul })
      .eq("kuis_id", owner.kuis.kuis_id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Rename quiz error:", error);
    return NextResponse.json({ error: "Gagal mengganti nama kuis" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  ctx: RouteContext<"/api/quiz/[id]">,
) {
  try {
    const { id } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;

    if (UNDELETABLE_STATUSES.includes(owner.kuis.status)) {
      return NextResponse.json(
        { error: "Kuis yang sedang dibuka untuk siswa tidak bisa dihapus." },
        { status: 409 },
      );
    }

    const { error } = await supabaseServer
      .from("kuis")
      .delete()
      .eq("kuis_id", owner.kuis.kuis_id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete quiz error:", error);
    return NextResponse.json({ error: "Gagal menghapus kuis" }, { status: 500 });
  }
}
