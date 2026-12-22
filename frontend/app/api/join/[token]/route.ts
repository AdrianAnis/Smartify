import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { getActiveSesiByToken, PARTICIPANT_COOKIE, setParticipantCookie } from "@/lib/classroom/session";
import { joinAsParticipant, getParticipantByToken, listParticipants } from "@/lib/classroom/participant";
import { checkClassQuizAccess, findStudentParticipant, joinAsStudent } from "@/lib/kelas/kuis-kelas.server";
import { publishQuizRealtimeEvent } from "@/lib/classroom/realtime";
import { checkRateLimit, rulesFor, tooManyRequests } from "@/lib/auth/rate-limit";
import { endQuizIfExpired } from "@/lib/classroom/end-quiz";
import { isOnRoster } from "@/lib/remedial/data.server";

const MAX_PARTICIPANTS = 50;

export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await ctx.params;
    const sesi = await getActiveSesiByToken(token);

    if (!sesi || !sesi.is_active) {
      return NextResponse.json(
        { error: "Tautan tidak valid atau sesi sudah berakhir." },
        { status: 404 },
      );
    }

    const kuis = sesi.kuis;

    if (!kuis) {
      return NextResponse.json({ error: "Data kuis tidak ditemukan." }, { status: 404 });
    }

    if (await endQuizIfExpired({ ...kuis, kuis_id: sesi.kuis_id })) {
      kuis.status = "selesai";
    }

    const access = await checkClassQuizAccess(request, sesi.kuis_id);
    if (access.kind === "denied") return access.response;

    const participantCookie = request.cookies.get(PARTICIPANT_COOKIE)?.value;
    let currentParticipant = null;
    let reattachToken: string | null = null;

    if (access.kind === "member") {
      const own = await findStudentParticipant(sesi.kuis_id, access.user.user_id);
      if (own) {
        currentParticipant = { peserta_id: own.peserta_id, nama: own.nama, status: own.status };
        if (participantCookie !== own.session_token) reattachToken = own.session_token;
      }
    } else if (participantCookie) {
      const p = await getParticipantByToken(participantCookie, request);
      if (p && p.kuis_id === sesi.kuis_id) {
        currentParticipant = p;
      }
    }

    const respond = (body: Record<string, unknown>, init?: ResponseInit) => {
      const response = NextResponse.json(body, init);
      if (reattachToken) setParticipantCookie(response, reattachToken);
      return response;
    };

    if (kuis.status === "selesai") {
      return respond(
        {
          error: "Sesi kuis sudah berakhir.",
          status: "selesai",
          isRegistered: Boolean(currentParticipant),
        },
        { status: 410 },
      );
    }

    if (kuis.status === "ongoing" && !currentParticipant) {
      return respond(
        {
          error: "Kuis sudah dimulai. Pendaftaran peserta baru telah ditutup.",
          status: "ongoing",
          isRegistered: false,
        },
        { status: 409 },
      );
    }

    const participants = await listParticipants(sesi.kuis_id);

    return respond({
      sesiId: sesi.sesi_id,
      kuisId: sesi.kuis_id,
      judul: kuis.judul,
      totalSoal: kuis.total_soal,
      durasiMenit: kuis.durasi_menit,
      status: kuis.status,
      jumlahPeserta: participants.length,
      namaPeserta: currentParticipant && kuis.status === "waiting" ? participants.map((p) => p.nama) : [],
      isRegistered: Boolean(currentParticipant),
      kuisKelas: access.kind === "member",
      namaAkun: access.kind === "member" ? access.user.nama : null,
      namaKelas: access.kind === "member" ? access.namaKelas : null,
      participant: currentParticipant
        ? {
            pesertaId: currentParticipant.peserta_id,
            nama: currentParticipant.nama,
            status: currentParticipant.status,
          }
        : null,
    });
  } catch (error) {
    console.error("Get join info error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan." }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  ctx: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await ctx.params;
    const sesi = await getActiveSesiByToken(token);

    if (!sesi || !sesi.is_active) {
      return NextResponse.json(
        { error: "Tautan tidak valid atau sesi sudah berakhir." },
        { status: 404 },
      );
    }

    const kuis = sesi.kuis;
    if (!kuis || kuis.status !== "waiting") {
      return NextResponse.json(
        { error: "Tidak bisa bergabung. Kuis sudah dimulai atau berakhir." },
        { status: 409 },
      );
    }

    const access = await checkClassQuizAccess(request, sesi.kuis_id);
    if (access.kind === "denied") return access.response;

    if (access.kind === "member") {
      const own = await findStudentParticipant(sesi.kuis_id, access.user.user_id);
      if (own) return studentJoinResponse(own, sesi.kuis_id);
    }

    const [limit, { count: participantCount }] = await Promise.all([
      checkRateLimit(rulesFor("joinQuiz", request)),
      supabaseServer
        .from("peserta_kuis")
        .select("peserta_id", { count: "exact", head: true })
        .eq("kuis_id", sesi.kuis_id),
    ]);
    if (!limit.allowed) return tooManyRequests(limit.retryAfter);
    if ((participantCount ?? 0) >= MAX_PARTICIPANTS) {
      return NextResponse.json(
        { error: "Ruang tunggu sudah penuh. Hubungi guru." },
        { status: 409 },
      );
    }

    if (access.kind === "member") {
      const peserta = await joinAsStudent(sesi.kuis_id, sesi.sesi_id, access.user);
      await publishQuizRealtimeEvent(token, "participant_changed");
      return studentJoinResponse(peserta, sesi.kuis_id);
    }

    const body = await request.json();
    const nama = String(body.nama ?? "").trim();

    if (!nama || nama.length < 2) {
      return NextResponse.json(
        { error: "Nama harus diisi minimal 2 karakter." },
        { status: 400 },
      );
    }

    if (nama.length > 50) {
      return NextResponse.json(
        { error: "Nama maksimal 50 karakter." },
        { status: 400 },
      );
    }

    if (typeof kuis.parent_kuis_id === "number" && !(await isOnRoster(sesi.kuis_id, nama))) {
      return NextResponse.json(
        { error: "Nama tidak ada di daftar kuis remedial ini. Hubungi guru." },
        { status: 403 },
      );
    }

    const { peserta, sessionToken } = await joinAsParticipant(
      sesi.kuis_id,
      sesi.sesi_id,
      nama,
    );
    await publishQuizRealtimeEvent(token, "participant_changed");

    const response = NextResponse.json({
      pesertaId: peserta.peserta_id,
      nama: peserta.nama,
      kuisId: sesi.kuis_id,
    });

    setParticipantCookie(response, sessionToken);
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan.";
    if (message.includes("Nama sudah digunakan")) {
      return NextResponse.json({ error: message }, { status: 409 });
    }
    console.error("Join participant error:", error);
    return NextResponse.json({ error: "Gagal bergabung ke kuis." }, { status: 500 });
  }
}

function studentJoinResponse(peserta: { peserta_id: number; nama: string; session_token: string }, kuisId: number) {
  const response = NextResponse.json({ pesertaId: peserta.peserta_id, nama: peserta.nama, kuisId });
  setParticipantCookie(response, peserta.session_token);
  return response;
}
