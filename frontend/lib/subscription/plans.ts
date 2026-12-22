import { whatsappUrl } from "@/lib/contact";

export const MONTHLY_DAYS = 30;
export const WEEKLY_DAYS = 7;
export const PLAN_PERIOD_DAYS = MONTHLY_DAYS;
export const SERVICE_FEE_RATE = 0.01;

export const ENTERPRISE_CONTACT_URL = whatsappUrl(
  "Halo Smartify, saya ingin menanyakan paket Enterprise untuk sekolah.",
);

export const PLAN_IDS = ["starter", "pro", "enterprise"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export const CHECKOUT_PLAN_IDS = ["starter", "pro"] as const;
export type CheckoutPlanId = (typeof CHECKOUT_PLAN_IDS)[number];

export const PLAN_CODES = ["starter_monthly", "starter_weekly", "pro_monthly", "pro_weekly"] as const;
export type PlanCode = (typeof PLAN_CODES)[number];
export type PlanKey = PlanCode | "enterprise";
export type PlanCadence = "monthly" | "weekly";

export interface PlanDefinition {
  id: PlanId;
  code: PlanKey;
  name: string;
  cadence: PlanCadence;
  durationDays: number;
  priceIdr: number | null;
  checkout: boolean;
  generatePerPeriod: number | null;
  maxQuestionsPerGenerate: number | null;
  mixedQuestionTypes: boolean;
  hardDifficulty: boolean;
  remedial: boolean;
  kisiKisi: boolean;
  chatbotMessagesPerPeriod: number | null;
  paperChecksPerPeriod: number | null;
  maxKelas: number | null;
  penjelasanPerPeriod: number | null;
}

const STARTER_BASE = {
  id: "starter",
  maxQuestionsPerGenerate: 20,
  mixedQuestionTypes: false,
  hardDifficulty: false,
  remedial: false,
  kisiKisi: false,
  chatbotMessagesPerPeriod: 0,
  paperChecksPerPeriod: 0,
  maxKelas: 2,
  checkout: true,
} as const;

const PRO_BASE = {
  id: "pro",
  maxQuestionsPerGenerate: 30,
  mixedQuestionTypes: true,
  hardDifficulty: true,
  remedial: true,
  kisiKisi: true,
  maxKelas: 5,
  checkout: true,
} as const;

export const PLAN_BY_CODE: Record<PlanKey, PlanDefinition> = {
  starter_monthly: {
    ...STARTER_BASE,
    code: "starter_monthly",
    name: "Starter",
    cadence: "monthly",
    durationDays: MONTHLY_DAYS,
    priceIdr: 49000,
    generatePerPeriod: 15,
    penjelasanPerPeriod: 250,
  },
  starter_weekly: {
    ...STARTER_BASE,
    code: "starter_weekly",
    name: "Starter Mingguan",
    cadence: "weekly",
    durationDays: WEEKLY_DAYS,
    priceIdr: 15000,
    generatePerPeriod: 4,
    penjelasanPerPeriod: 60,
  },
  pro_monthly: {
    ...PRO_BASE,
    code: "pro_monthly",
    name: "Pro",
    cadence: "monthly",
    durationDays: MONTHLY_DAYS,
    priceIdr: 149000,
    generatePerPeriod: 60,
    chatbotMessagesPerPeriod: 300,
    paperChecksPerPeriod: 100,
    penjelasanPerPeriod: 800,
  },
  pro_weekly: {
    ...PRO_BASE,
    code: "pro_weekly",
    name: "Pro Mingguan",
    cadence: "weekly",
    durationDays: WEEKLY_DAYS,
    priceIdr: 45000,
    generatePerPeriod: 14,
    chatbotMessagesPerPeriod: 70,
    paperChecksPerPeriod: 25,
    penjelasanPerPeriod: 200,
  },
  enterprise: {
    id: "enterprise",
    code: "enterprise",
    name: "Enterprise",
    cadence: "monthly",
    durationDays: MONTHLY_DAYS,
    priceIdr: null,
    checkout: false,
    generatePerPeriod: null,
    maxQuestionsPerGenerate: null,
    mixedQuestionTypes: true,
    hardDifficulty: true,
    remedial: true,
    kisiKisi: true,
    chatbotMessagesPerPeriod: null,
    paperChecksPerPeriod: null,
    maxKelas: null,
    penjelasanPerPeriod: null,
  },
};

export const PLANS: Record<PlanId, PlanDefinition> = {
  starter: PLAN_BY_CODE.starter_monthly,
  pro: PLAN_BY_CODE.pro_monthly,
  enterprise: PLAN_BY_CODE.enterprise,
};

export const PLAN_TIER_RANK: Record<PlanId, number> = { starter: 1, pro: 2, enterprise: 3 };

export function isPlanCode(value: unknown): value is PlanCode {
  return typeof value === "string" && (PLAN_CODES as readonly string[]).includes(value);
}

export function planCodeFor(tier: CheckoutPlanId, cadence: PlanCadence): PlanCode {
  return `${tier}_${cadence}`;
}

export function serviceFee(priceIdr: number) {
  return Math.round(priceIdr * SERVICE_FEE_RATE);
}

export interface PriceQuote {
  code: PlanCode;
  priceIdr: number;
  serviceFeeIdr: number;
  totalIdr: number;
}

export function quoteFor(code: PlanCode): PriceQuote {
  const priceIdr = PLAN_BY_CODE[code].priceIdr;
  if (priceIdr === null) throw new Error(`Paket ${code} tidak punya harga`);
  const serviceFeeIdr = serviceFee(priceIdr);
  return { code, priceIdr, serviceFeeIdr, totalIdr: priceIdr + serviceFeeIdr };
}

export function weeklyEquivalent(monthlyPriceIdr: number) {
  const perWeek = monthlyPriceIdr / (MONTHLY_DAYS / WEEKLY_DAYS);
  return Math.round(perWeek / 100) * 100;
}

export interface SubscriptionSnapshot {
  subscriptionStatus: string | null | undefined;
  expiredAt: string | null | undefined;
  periodStartedAt: string | null | undefined;
}

export interface ActiveSubscription {
  plan: PlanDefinition;
  expiredAt: Date;
  periodStartedAt: Date;
}

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && (PLAN_IDS as readonly string[]).includes(value);
}

export function resolvePlan(status: unknown): PlanDefinition | null {
  if (isPlanCode(status) || status === "enterprise") return PLAN_BY_CODE[status];
  if (isPlanId(status)) return PLANS[status];
  return null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function getActiveSubscription(
  snapshot: SubscriptionSnapshot,
  now: Date = new Date(),
): ActiveSubscription | null {
  const plan = resolvePlan(snapshot.subscriptionStatus);
  if (!plan) return null;
  if (!snapshot.expiredAt) return null;

  const expiredAt = new Date(snapshot.expiredAt);
  if (Number.isNaN(expiredAt.getTime()) || expiredAt.getTime() <= now.getTime()) return null;

  const periodStartedAt = snapshot.periodStartedAt
    ? new Date(snapshot.periodStartedAt)
    : new Date(expiredAt.getTime() - plan.durationDays * DAY_MS);

  return { plan, expiredAt, periodStartedAt };
}

export function formatLongDate(date: Date) {
  return date.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

export function formatEndsAt(date: Date) {
  const time = date
    .toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" })
    .replace(":", ".");
  return `${formatLongDate(date)} pukul ${time}`;
}

export function periodUnit(plan: PlanDefinition) {
  return plan.cadence === "weekly" ? "minggu" : "bulan";
}

export function quotaExhaustedMessage(label: string, subscription: ActiveSubscription, used: number, limit: number) {
  return `Kuota ${label} ${periodUnit(subscription.plan)} ini sudah habis (${used} dari ${limit}). Kuota baru tersedia pada ${formatLongDate(subscription.expiredAt)}.`;
}

export type ProFeature = "kisiKisi" | "remedial" | "paperCheck" | "asisten";

export const PRO_FEATURE_NAMES: Record<ProFeature, string> = {
  kisiKisi: "Kisi-kisi",
  remedial: "Remedial",
  paperCheck: "Pemeriksaan kertas",
  asisten: "Asisten AI",
};

export function planHasFeature(plan: PlanDefinition, feature: ProFeature) {
  if (feature === "kisiKisi") return plan.kisiKisi;
  if (feature === "remedial") return plan.remedial;
  if (feature === "asisten") return plan.chatbotMessagesPerPeriod !== 0;
  return plan.paperChecksPerPeriod !== 0;
}

export function isCheckoutPlanId(value: unknown): value is CheckoutPlanId {
  return typeof value === "string" && (CHECKOUT_PLAN_IDS as readonly string[]).includes(value);
}

export function parseCheckoutParam(value: unknown): PlanCode | null {
  if (isPlanCode(value)) return value;
  if (isCheckoutPlanId(value)) return planCodeFor(value, "monthly");
  return null;
}
