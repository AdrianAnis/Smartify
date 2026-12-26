import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ byColumn: {} as Record<string, unknown>, update: vi.fn() }));

vi.mock("@/lib/subscription/entitlement.server", () => ({ getActiveEntitlement: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  supabaseServer: {
    from: () => ({
      select: () => ({
        eq: (column: string) => ({ maybeSingle: async () => ({ data: db.byColumn[column] ?? null }) }),
      }),
      update: db.update,
    }),
  },
}));

import { AdminAccountError, findOrCreateGoogleUser } from "@/lib/auth/auth-service";

const profile = { googleId: "g-1", email: "akun@example.com", nama: "Akun", avatarUrl: null };
const account = (tipe_akun: string) => ({ user_id: 7, email: profile.email, role: "guru", tipe_akun });

describe("login Google", () => {
  beforeEach(() => {
    db.byColumn = {};
    db.update.mockClear();
  });

  it("menolak admin yang sudah terhubung ke Google", async () => {
    db.byColumn = { google_id: account("admin_smartify") };
    await expect(findOrCreateGoogleUser(profile)).rejects.toBeInstanceOf(AdminAccountError);
  });

  it("menolak admin tanpa menghubungkan akun Google", async () => {
    db.byColumn = { email: account("admin_smartify") };
    await expect(findOrCreateGoogleUser(profile)).rejects.toBeInstanceOf(AdminAccountError);
    expect(db.update).not.toHaveBeenCalled();
  });

  it("menerima guru", async () => {
    db.byColumn = { google_id: account("smartify_user") };
    await expect(findOrCreateGoogleUser(profile)).resolves.toMatchObject({ user_id: 7 });
  });
});
