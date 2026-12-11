import { isPlanCode, type PlanCode } from "./plans";

export interface PeriodRow {
  plan_code: string;
  starts_at: string;
  ends_at: string;
}

export interface Entitlement {
  subscriptionStatus: PlanCode | "enterprise";
  expiredAt: string;
  periodStartedAt: string;
}

function isKnownCode(code: string): code is PlanCode | "enterprise" {
  return isPlanCode(code) || code === "enterprise";
}

export function pickActiveEntitlement(rows: PeriodRow[], now: Date = new Date()): Entitlement | null {
  const nowMs = now.getTime();
  let best: PeriodRow | null = null;
  for (const row of rows) {
    if (!isKnownCode(row.plan_code)) continue;
    const start = new Date(row.starts_at).getTime();
    const end = new Date(row.ends_at).getTime();
    if (Number.isNaN(start) || Number.isNaN(end)) continue;
    if (start > nowMs || end <= nowMs) continue;
    if (!best || end > new Date(best.ends_at).getTime()) best = row;
  }
  if (!best || !isKnownCode(best.plan_code)) return null;
  return { subscriptionStatus: best.plan_code, expiredAt: best.ends_at, periodStartedAt: best.starts_at };
}
