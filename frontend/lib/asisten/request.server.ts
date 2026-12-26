import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest, type SessionUser } from "@/lib/auth/auth-service";
import { ASISTEN_ENABLED } from "@/lib/asisten/feature";
import { requireFeature } from "@/lib/subscription/require-feature";
import type { ActiveSubscription } from "@/lib/subscription/plans";

type AsistenAccess =
  | { ok: true; user: SessionUser; subscription: ActiveSubscription }
  | { ok: false; response: NextResponse };

export async function requireAsisten(request: NextRequest): Promise<AsistenAccess> {
  if (!ASISTEN_ENABLED) {
    return { ok: false, response: NextResponse.json({ error: "Asisten belum tersedia." }, { status: 404 }) };
  }
  const user = await getUserFromRequest(request);
  if (!user) return { ok: false, response: NextResponse.json({ error: "Sesi berakhir. Masuk lagi." }, { status: 401 }) };
  const feature = requireFeature(user, "asisten");
  if (!feature.ok) return feature;
  return { ok: true, user, subscription: feature.subscription };
}
