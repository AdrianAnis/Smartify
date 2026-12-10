import "server-only";
import { NextResponse } from "next/server";
import type { SessionUser } from "@/lib/auth/auth-service";
import {
  PRO_FEATURE_NAMES,
  getActiveSubscription,
  planHasFeature,
  type ActiveSubscription,
  type ProFeature,
} from "./plans";

type FeatureResult = { ok: true; subscription: ActiveSubscription } | { ok: false; response: NextResponse };

export function requireFeature(user: SessionUser, feature: ProFeature): FeatureResult {
  const subscription = getActiveSubscription({
    subscriptionStatus: user.subscription_status,
    expiredAt: user.expired_at,
    periodStartedAt: user.period_started_at,
  });
  if (!subscription || !planHasFeature(subscription.plan, feature)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `${PRO_FEATURE_NAMES[feature]} hanya tersedia untuk paket Pro. Buka halaman Paket untuk berlangganan.`, code: "SUBSCRIPTION_LIMIT" },
        { status: 403 },
      ),
    };
  }
  return { ok: true, subscription };
}
