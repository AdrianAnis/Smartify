import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { requireFeature } from "@/lib/subscription/require-feature";
import type { SessionUser } from "@/lib/auth/auth-service";
import type { ProFeature } from "@/lib/subscription/plans";

const DAY = 24 * 60 * 60 * 1000;

function userWith(status: string, endsInDays = 3): SessionUser {
  return {
    user_id: 1,
    email: "guru@example.com",
    nama: "Guru",
    role: "guru",
    avatar_url: null,
    subscription_status: status,
    expired_at: new Date(Date.now() + endsInDays * DAY).toISOString(),
    period_started_at: new Date(Date.now() - 2 * DAY).toISOString(),
  };
}

const features: ProFeature[] = ["kisiKisi", "remedial", "paperCheck", "asisten"];

describe("requireFeature per kode paket", () => {
  it.each(["starter_monthly", "starter_weekly"])("%s ditolak untuk semua fitur Pro", (status) => {
    for (const feature of features) {
      const result = requireFeature(userWith(status), feature);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.response.status).toBe(403);
    }
  });

  it.each(["pro_monthly", "pro_weekly", "enterprise"])("%s diizinkan", (status) => {
    for (const feature of features) {
      expect(requireFeature(userWith(status), feature).ok).toBe(true);
    }
  });

  it("paket yang sudah berakhir ditolak", () => {
    expect(requireFeature(userWith("pro_weekly", -1), "asisten").ok).toBe(false);
  });

  it("pengguna tanpa paket ditolak", () => {
    expect(requireFeature({ ...userWith("free"), expired_at: null, period_started_at: null }, "remedial").ok).toBe(false);
  });
});
