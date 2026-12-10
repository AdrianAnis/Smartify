export const PLAN_PERIOD_DAYS = 30;

export const ENTERPRISE_CONTACT_URL = `https://wa.me/6281243205089?text=${encodeURIComponent(
  "Halo Smartify, saya ingin menanyakan paket Enterprise untuk sekolah.",
)}`;

export const PLAN_IDS = ["starter", "pro", "enterprise"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export const CHECKOUT_PLAN_IDS = ["starter", "pro"] as const;
export type CheckoutPlanId = (typeof CHECKOUT_PLAN_IDS)[number];

export interface PlanDefinition {
  id: PlanId;
  name: string;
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
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  starter: {
    id: "starter",
    name: "Starter",
    priceIdr: 49000,
    checkout: true,
    generatePerPeriod: 15,
    maxQuestionsPerGenerate: 20,
    mixedQuestionTypes: false,
    hardDifficulty: false,
    remedial: false,
    kisiKisi: false,
    chatbotMessagesPerPeriod: 0,
    paperChecksPerPeriod: 0,
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceIdr: 149000,
    checkout: true,
    generatePerPeriod: 60,
    maxQuestionsPerGenerate: 30,
    mixedQuestionTypes: true,
    hardDifficulty: true,
    remedial: true,
    kisiKisi: true,
    chatbotMessagesPerPeriod: 300,
    paperChecksPerPeriod: 100,
  },
  enterprise: {
    id: "enterprise",
    name: "Enterprise",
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
  },
};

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

export function getActiveSubscription(
  snapshot: SubscriptionSnapshot,
  now: Date = new Date(),
): ActiveSubscription | null {
  if (!isPlanId(snapshot.subscriptionStatus)) return null;
  if (!snapshot.expiredAt) return null;

  const expiredAt = new Date(snapshot.expiredAt);
  if (Number.isNaN(expiredAt.getTime()) || expiredAt.getTime() <= now.getTime()) return null;

  const periodStartedAt = snapshot.periodStartedAt
    ? new Date(snapshot.periodStartedAt)
    : new Date(expiredAt.getTime() - PLAN_PERIOD_DAYS * 24 * 60 * 60 * 1000);

  return { plan: PLANS[snapshot.subscriptionStatus], expiredAt, periodStartedAt };
}

export function getPeriodEnd(periodStartedAt: Date): Date {
  return new Date(periodStartedAt.getTime() + PLAN_PERIOD_DAYS * 24 * 60 * 60 * 1000);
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
