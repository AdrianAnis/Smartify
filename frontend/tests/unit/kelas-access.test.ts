import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import type { SessionUser } from "@/lib/auth/auth-service";

type Row = Record<string, unknown>;

const db: { tables: Record<string, Row[]>; user: SessionUser | null } = { tables: {}, user: null };

vi.mock("@/lib/auth/auth-service", () => ({
  getUserFromRequest: async () => db.user,
}));

vi.mock("@/lib/supabase/server", () => ({
  supabaseServer: {
    from(table: string) {
      const filters: [string, unknown][] = [];
      const rows = () => (db.tables[table] ?? []).filter((row) => filters.every(([column, value]) => row[column] === value));
      const builder = {
        select: () => builder,
        order: () => builder,
        limit: () => builder,
        eq(column: string, value: unknown) {
          filters.push([column, value]);
          return builder;
        },
        maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
      };
      return builder;
    },
  },
}));

const { findOwnedActiveKelas, requireKelasMember, requireKelasOwner } = await import("@/lib/kelas/access.server");
const { checkClassQuizAccess } = await import("@/lib/kelas/kuis-kelas.server");

const KELAS_ID = "93f7acb2-9fe2-402a-b3cb-58ae47e67406";
const request = {} as NextRequest;

function user(userId: number, role: string): SessionUser {
  return {
    user_id: userId,
    email: `user${userId}@example.invalid`,
    nama: `User ${userId}`,
    role,
    avatar_url: null,
    subscription_status: "free",
    expired_at: null,
    period_started_at: null,
  };
}

beforeEach(() => {
  db.user = null;
  db.tables = {
    kelas: [{ kelas_id: 7, public_id: KELAS_ID, guru_id: 1, nama: "XI IPA 1", is_archived: false }],
    kelas_anggota: [
      { kelas_id: 7, siswa_id: 20, status: "aktif" },
      { kelas_id: 7, siswa_id: 21, status: "dikeluarkan" },
    ],
    kuis: [
      { kuis_id: 100, kelas_id: 7 },
      { kuis_id: 101, kelas_id: null },
    ],
  };
});

describe("requireKelasOwner", () => {
  it("allows the owning teacher", async () => {
    db.user = user(1, "guru");
    const result = await requireKelasOwner(request, KELAS_ID);
    expect(result.ok).toBe(true);
  });

  it("hides another teacher's class as not found", async () => {
    db.user = user(2, "guru");
    const result = await requireKelasOwner(request, KELAS_ID);
    expect(result.ok ? 200 : result.response.status).toBe(404);
  });

  it("rejects students, anonymous users and malformed ids", async () => {
    db.user = user(20, "siswa");
    let result = await requireKelasOwner(request, KELAS_ID);
    expect(result.ok ? 200 : result.response.status).toBe(403);

    db.user = null;
    result = await requireKelasOwner(request, KELAS_ID);
    expect(result.ok ? 200 : result.response.status).toBe(401);

    db.user = user(1, "guru");
    result = await requireKelasOwner(request, "7");
    expect(result.ok ? 200 : result.response.status).toBe(404);
  });
});

describe("requireKelasMember", () => {
  it("allows active members only", async () => {
    db.user = user(20, "siswa");
    expect((await requireKelasMember(request, KELAS_ID)).ok).toBe(true);

    db.user = user(21, "siswa");
    const kicked = await requireKelasMember(request, KELAS_ID);
    expect(kicked.ok ? 200 : kicked.response.status).toBe(404);

    db.user = user(22, "siswa");
    const stranger = await requireKelasMember(request, KELAS_ID);
    expect(stranger.ok ? 200 : stranger.response.status).toBe(404);
  });

  it("rejects teachers on student routes", async () => {
    db.user = user(1, "guru");
    const result = await requireKelasMember(request, KELAS_ID);
    expect(result.ok ? 200 : result.response.status).toBe(403);
  });
});

describe("checkClassQuizAccess", () => {
  it("leaves quizzes outside a class open", async () => {
    expect((await checkClassQuizAccess(request, 101)).kind).toBe("open");
  });

  it("asks anonymous visitors to sign in", async () => {
    const access = await checkClassQuizAccess(request, 100);
    expect(access.kind).toBe("denied");
    if (access.kind !== "denied") return;
    expect(access.response.status).toBe(401);
    expect(await access.response.json()).toMatchObject({ perluMasuk: true });
  });

  it("rejects kicked students and teachers, admits active members", async () => {
    db.user = user(21, "siswa");
    expect((await checkClassQuizAccess(request, 100)).kind).toBe("denied");

    db.user = user(1, "guru");
    expect((await checkClassQuizAccess(request, 100)).kind).toBe("denied");

    db.user = user(20, "siswa");
    expect((await checkClassQuizAccess(request, 100)).kind).toBe("member");
  });
});

describe("findOwnedActiveKelas", () => {
  it("returns the class only for its teacher while not archived", async () => {
    expect((await findOwnedActiveKelas(1, KELAS_ID))?.kelas_id).toBe(7);
    expect(await findOwnedActiveKelas(2, KELAS_ID)).toBeNull();
    expect(await findOwnedActiveKelas(1, "bukan-uuid")).toBeNull();
    db.tables.kelas[0].is_archived = true;
    expect(await findOwnedActiveKelas(1, KELAS_ID)).toBeNull();
  });
});

describe("pending join requests", () => {
  it("do not count as membership", async () => {
    db.tables.kelas_anggota.push({ kelas_id: 7, siswa_id: 22, status: "menunggu" });
    db.user = user(22, "siswa");
    const result = await requireKelasMember(request, KELAS_ID);
    expect(result.ok ? 200 : result.response.status).toBe(404);
  });
});
