import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ status: "waiting", kick: vi.fn() }));

vi.mock("@/lib/quiz/quiz-owner", () => ({
  requireQuizOwner: async () => ({ ok: true, user: { user_id: 1 }, kuis: { kuis_id: 1, status: mocks.status } }),
}));
vi.mock("@/lib/classroom/participant", () => ({ kickParticipant: mocks.kick, resolvePesertaId: async () => 9 }));
vi.mock("@/lib/classroom/realtime", () => ({ publishQuizRealtimeEventForQuiz: vi.fn() }));

import { DELETE } from "@/app/api/quiz/[id]/participants/[pesertaId]/route";

const kick = () =>
  DELETE(new NextRequest("http://localhost/x", { method: "DELETE" }), {
    params: Promise.resolve({ id: "x", pesertaId: "y" }),
  });

describe("keluarkan siswa", () => {
  beforeEach(() => vi.clearAllMocks());

  it("boleh saat ruang tunggu", async () => {
    mocks.status = "waiting";
    expect((await kick()).status).toBe(200);
    expect(mocks.kick).toHaveBeenCalledWith(9, 1);
  });

  it.each(["ongoing", "selesai"])("ditolak saat status %s", async (status) => {
    mocks.status = status;
    expect((await kick()).status).toBe(409);
    expect(mocks.kick).not.toHaveBeenCalled();
  });
});
