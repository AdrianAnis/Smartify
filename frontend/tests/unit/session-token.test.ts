import { expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({
  supabaseServer: {
    from: () => ({
      delete: () => ({ eq: () => ({ lt: async () => ({ error: null }) }) }),
      insert: async () => ({ error: null }),
    }),
  },
}));

import { createSession } from "@/lib/auth/auth-service";

it("gives every login to the same account its own token", async () => {
  vi.stubEnv("JWT_SECRET", "kunci-tes");
  const user = { user_id: 7, email: "guru@contoh.id", role: "guru" };
  const [first, second] = [await createSession(user), await createSession(user)];
  expect(first.token).not.toBe(second.token);
});
