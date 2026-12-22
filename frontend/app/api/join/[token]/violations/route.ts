import { NextRequest, NextResponse } from "next/server";
import { getActiveSesiByToken, PARTICIPANT_COOKIE } from "@/lib/classroom/session";
import { getParticipantByToken } from "@/lib/classroom/participant";
import { gradeAndSubmitQuiz, recordTabViolation } from "@/lib/classroom/quiz-play";
import { publishQuizRealtimeEvent } from "@/lib/classroom/realtime";
import { MAX_TAB_VIOLATIONS } from "@/lib/classroom/rules";

export async function POST(
  request: NextRequest,
  ctx: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await ctx.params;
    const sesi = await getActiveSesiByToken(token);

    if (!sesi || !sesi.is_active) {
      return NextResponse.json({ error: "Sesi tidak aktif." }, { status: 404 });
    }

    const participantToken = request.cookies.get(PARTICIPANT_COOKIE)?.value;
    if (!participantToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const peserta = await getParticipantByToken(participantToken, request);
    if (!peserta || peserta.kuis_id !== sesi.kuis_id) {
      return NextResponse.json({ error: "Peserta tidak valid." }, { status: 403 });
    }

    if (sesi.kuis?.status !== "ongoing" || peserta.status === "selesai") {
      return NextResponse.json({ success: true, violations: peserta.tab_violations ?? 0 });
    }

    const { violations } = await recordTabViolation(peserta.peserta_id);
    const autoSubmitted = violations >= MAX_TAB_VIOLATIONS;

    if (autoSubmitted) {
      await gradeAndSubmitQuiz(peserta.peserta_id, sesi.kuis_id);
    }
    await publishQuizRealtimeEvent(token, autoSubmitted ? "results_changed" : "participant_changed");

    return NextResponse.json({ success: true, violations, autoSubmitted });
  } catch (error) {
    console.error("Record violation error:", error);
    return NextResponse.json({ error: "Gagal mencatat pelanggaran." }, { status: 500 });
  }
}
