import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GoogleProfile } from "@/lib/auth/auth-service";

const db = vi.hoisted(() => ({
  existing: null as Record<string, unknown> | null,
  inserted: [] as Record<string, unknown>[],
}));

vi.mock("@/lib/supabase/server", () => ({
  supabaseServer: {
    from: () => {
      let column = "";
      let result: Record<string, unknown> | null = null;
      const query = {
        select: () => query,
        eq: (name: string) => {
          column = name;
          return query;
        },
        update: (values: Record<string, unknown>) => {
          result = { ...db.existing, ...values };
          return query;
        },
        insert: (values: Record<string, unknown>) => {
          db.inserted.push(values);
          result = { user_id: 9, ...values };
          return query;
        },
        delete: () => query,
        maybeSingle: async () => ({ data: column === "email" ? db.existing : null, error: null }),
        single: async () => ({ data: result, error: null }),
      };
      return query;
    },
  },
}));

import { findOrCreateGoogleUser } from "@/lib/auth/auth-service";
import { parseOAuthState } from "@/lib/auth/google";

const profile: GoogleProfile = { googleId: "g-1", email: "Baru@contoh.id", nama: "Baru", avatarUrl: null };

describe("google login", () => {
  beforeEach(() => {
    db.existing = null;
    db.inserted = [];
  });

  it("does not create an account from the login page", async () => {
    expect(await findOrCreateGoogleUser(profile, null)).toBeNull();
    expect(db.inserted).toHaveLength(0);
  });

  it("creates the chosen role from the register page", async () => {
    expect(await findOrCreateGoogleUser(profile, "guru")).toMatchObject({ role: "guru" });
    expect(await findOrCreateGoogleUser(profile, "siswa")).toMatchObject({ role: "siswa" });
    expect(db.inserted).toHaveLength(2);
  });

  it("links an existing account and keeps its role", async () => {
    db.existing = { user_id: 5, email: "baru@contoh.id", role: "siswa", avatar_url: null };
    expect(await findOrCreateGoogleUser(profile, null)).toMatchObject({ user_id: 5, role: "siswa", google_id: "g-1" });
    expect(await findOrCreateGoogleUser(profile, "guru")).toMatchObject({ user_id: 5, role: "siswa" });
    expect(db.inserted).toHaveLength(0);
  });

  it("keeps a missing or unknown role empty in the login state", () => {
    const state = { state: "s", codeVerifier: "c", nonce: "n", redirect: "/dashboard" };
    expect(parseOAuthState(JSON.stringify(state))?.peran).toBeNull();
    expect(parseOAuthState(JSON.stringify({ ...state, peran: "admin" }))?.peran).toBeNull();
    expect(parseOAuthState(JSON.stringify({ ...state, peran: "siswa" }))?.peran).toBe("siswa");
  });
});
