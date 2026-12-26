import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ enabled: false, getUser: vi.fn(), from: vi.fn() }));

vi.mock("@/lib/paper/feature", () => ({
  get PAPER_CHECK_ENABLED() {
    return mocks.enabled;
  },
}));
vi.mock("@/lib/auth/auth-service", () => ({ getUserFromRequest: mocks.getUser }));
vi.mock("@/lib/supabase/server", () => ({ supabaseServer: { from: mocks.from } }));

import { GET, POST } from "@/app/api/quiz/[id]/pemeriksaan/route";
import { requirePemeriksaanOwner } from "@/lib/paper/pemeriksaan.server";

const request = () => new NextRequest("http://localhost/api/pemeriksaan/x");
const ctx = { params: Promise.resolve({ id: "x" }) };

describe("flag pemeriksaan kertas", () => {
  beforeEach(() => {
    mocks.enabled = false;
    vi.clearAllMocks();
  });

  it("menutup semua endpoint saat fitur dimatikan", async () => {
    const owner = await requirePemeriksaanOwner(request(), "x");
    expect(owner.ok).toBe(false);
    if (!owner.ok) expect(owner.response.status).toBe(404);
    expect((await GET(request(), ctx)).status).toBe(404);
    expect((await POST(request(), ctx)).status).toBe(404);
    expect(mocks.getUser).not.toHaveBeenCalled();
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("melanjutkan ke pengecekan login saat fitur dinyalakan", async () => {
    mocks.enabled = true;
    mocks.getUser.mockResolvedValue(null);
    const owner = await requirePemeriksaanOwner(request(), "x");
    expect(owner.ok).toBe(false);
    if (!owner.ok) expect(owner.response.status).toBe(401);
  });
});
