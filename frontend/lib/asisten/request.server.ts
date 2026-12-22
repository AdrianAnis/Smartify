import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest, type SessionUser } from "@/lib/auth/auth-service";
import { isStudentRole } from "@/lib/auth/roles";
import { requireFeature } from "@/lib/subscription/require-feature";
import type { ActiveSubscription } from "@/lib/subscription/plans";

type AsistenAccess =
  | { ok: true; user: SessionUser; subscription: ActiveSubscription }
  | { ok: false; response: NextResponse };

export async function requireAsisten(request: NextRequest): Promise<AsistenAccess> {
  const user = await getUserFromRequest(request);
  if (!user) return { ok: false, response: NextResponse.json({ error: "Sesi berakhir. Masuk lagi." }, { status: 401 }) };
  if (isStudentRole(user.role)) return { ok: false, response: NextResponse.json({ error: "Akun Anda tidak punya akses ke fitur ini." }, { status: 403 }) };
  const feature = requireFeature(user, "asisten");
  if (!feature.ok) return feature;
  return { ok: true, user, subscription: feature.subscription };
}
