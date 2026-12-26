import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  participant: vi.fn(),
  submitted: vi.fn(),
  grade: vi.fn(),
  publish: vi.fn(),
}));

vi.mock("@/lib/classroom/session", () => ({
  PARTICIPANT_COOKIE: "peserta",
  getActiveSesiByToken: async () => ({ kuis_id: 1, is_active: true, kuis: { status: "ongoing" } }),
}));
vi.mock("@/lib/classroom/participant", () => ({ getParticipantByToken: mocks.participant }));
vi.mock("@/lib/classroom/quiz-play", () => ({ getSubmittedResult: mocks.submitted, gradeAndSubmitQuiz: mocks.grade }));
vi.mock("@/lib/classroom/realtime", () => ({ publishQuizRealtimeEvent: mocks.publish }));

import { POST } from "@/app/api/join/[token]/submit/route";

const result = { score: 80, statusKelulusan: "lulus", kkm: 75, totalSoal: 5, benarCount: 4 };

function submit() {
  const request = new NextRequest("http://localhost/api/join/t/submit", { method: "POST", headers: { cookie: "peserta=x" } });
  return POST(request, { params: Promise.resolve({ token: "t" }) });
}

describe("kumpulkan kuis", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.grade.mockResolvedValue(result);
  });

  it("menilai kiriman pertama", async () => {
    mocks.participant.mockResolvedValue({ peserta_id: 9, kuis_id: 1, status: "mengerjakan" });
    expect((await submit()).status).toBe(200);
    expect(mocks.grade).toHaveBeenCalledOnce();
    expect(mocks.publish).toHaveBeenCalledOnce();
  });

  it("mengembalikan hasil lama pada kiriman kedua", async () => {
    mocks.participant.mockResolvedValue({ peserta_id: 9, kuis_id: 1, status: "selesai" });
    mocks.submitted.mockResolvedValue(result);
    const response = await submit();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true, score: 80 });
    expect(mocks.grade).not.toHaveBeenCalled();
    expect(mocks.publish).not.toHaveBeenCalled();
  });

  it("menilai ulang jika status selesai tetapi hasil belum tersimpan", async () => {
    mocks.participant.mockResolvedValue({ peserta_id: 9, kuis_id: 1, status: "selesai" });
    mocks.submitted.mockResolvedValue(null);
    expect((await submit()).status).toBe(200);
    expect(mocks.grade).toHaveBeenCalledOnce();
  });
});
