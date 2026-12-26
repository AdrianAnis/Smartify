import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const getUserFromRequest = vi.hoisted(() => vi.fn());

vi.mock("@/lib/asisten/feature", () => ({ ASISTEN_ENABLED: false }));
vi.mock("@/lib/auth/auth-service", () => ({ getUserFromRequest }));

import { requireAsisten } from "@/lib/asisten/request.server";

describe("requireAsisten", () => {
  it("menolak semua permintaan saat fitur dimatikan", async () => {
    const access = await requireAsisten(new NextRequest("http://localhost/api/asisten"));
    expect(access.ok).toBe(false);
    if (!access.ok) expect(access.response.status).toBe(404);
    expect(getUserFromRequest).not.toHaveBeenCalled();
  });
});
