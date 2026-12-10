import "server-only";
import type { SessionUser } from "@/lib/auth/auth-service";
import { getActiveSubscription } from "@/lib/subscription/plans";
import { countSheetsUsed } from "./pemeriksaan.server";

export async function describeSheetQuota(user: SessionUser) {
  const subscription = getActiveSubscription({
    subscriptionStatus: user.subscription_status,
    expiredAt: user.expired_at,
    periodStartedAt: user.period_started_at,
  });
  if (!subscription) return { limit: 0, used: 0 };
  const limit = subscription.plan.paperChecksPerPeriod;
  return { limit, used: await countSheetsUsed(user.user_id, subscription.periodStartedAt) };
}
