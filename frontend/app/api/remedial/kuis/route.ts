import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { getUserFromRequest } from "@/lib/auth/auth-service";
import { isStudentRole } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });
    if (isStudentRole(user.role)) return NextResponse.json({ error: "Akun Anda tidak punya akses ke fitur ini." }, { status: 403 });

    const { data: kuisRows, error: kuisError } = await supabaseServer
      .from("kuis")
      .select("kuis_id, public_id, judul, total_soal, kkm, created_at")
      .eq("guru_id", user.user_id)
      .eq("status", "selesai")
      .eq("mode_jawaban", "digital")
      .order("created_at", { ascending: false })
      .limit(200);
    if (kuisError) throw kuisError;

    const kuisIds = (kuisRows ?? []).map((row) => row.kuis_id as number);
    const { data: hasilRows, error: hasilError } =
      kuisIds.length > 0
        ? await supabaseServer.from("hasil_kuis").select("kuis_id, score").in("kuis_id", kuisIds)
        : { data: [], error: null };
    if (hasilError) throw hasilError;

    const scoresByKuis = new Map<number, number[]>();
    for (const row of hasilRows ?? []) {
      const list = scoresByKuis.get(row.kuis_id as number) ?? [];
      list.push(Number(row.score));
      scoresByKuis.set(row.kuis_id as number, list);
    }

    const quizzes = (kuisRows ?? []).flatMap((row) => {
      const scores = scoresByKuis.get(row.kuis_id as number) ?? [];
      if (scores.length === 0) return [];
      return [
        {
          public_id: row.public_id as string,
          judul: row.judul as string,
          total_soal: Number(row.total_soal),
          kkm: Number(row.kkm),
          created_at: row.created_at as string,
          siswa_selesai: scores.length,
          di_bawah_kkm: scores.filter((score) => score < Number(row.kkm)).length,
        },
      ];
    });

    return NextResponse.json({ quizzes });
  } catch (error) {
    console.error("List remedial quizzes error:", error);
    return NextResponse.json({ error: "Daftar kuis belum bisa dimuat. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
