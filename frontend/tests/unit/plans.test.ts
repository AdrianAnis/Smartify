import { describe, expect, it } from "vitest";
import {
  PLANS,
  getActiveSubscription,
  getPeriodEnd,
  isCheckoutPlanId,
  planHasFeature,
} from "@/lib/subscription/plans";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-09T00:00:00.000Z");

describe("getActiveSubscription", () => {
  it("menolak nilai status lama premium", () => {
    const result = getActiveSubscription(
      { subscriptionStatus: "premium", expiredAt: new Date(now.getTime() + DAY).toISOString(), periodStartedAt: null },
      now,
    );
    expect(result).toBeNull();
  });

  it("menolak paket yang sudah kedaluwarsa", () => {
    const result = getActiveSubscription(
      { subscriptionStatus: "pro", expiredAt: new Date(now.getTime() - DAY).toISOString(), periodStartedAt: null },
      now,
    );
    expect(result).toBeNull();
  });

  it("menolak paket tanpa tanggal berakhir", () => {
    expect(getActiveSubscription({ subscriptionStatus: "starter", expiredAt: null, periodStartedAt: null }, now)).toBeNull();
  });

  it("mengembalikan paket aktif dan memakai periode 30 hari bila awal periode kosong", () => {
    const expiredAt = new Date(now.getTime() + 10 * DAY);
    const result = getActiveSubscription(
      { subscriptionStatus: "starter", expiredAt: expiredAt.toISOString(), periodStartedAt: null },
      now,
    );
    expect(result?.plan).toBe(PLANS.starter);
    expect(result?.periodStartedAt.getTime()).toBe(expiredAt.getTime() - 30 * DAY);
  });

  it("memakai awal periode yang tersimpan", () => {
    const periodStart = new Date(now.getTime() - 5 * DAY);
    const result = getActiveSubscription(
      {
        subscriptionStatus: "pro",
        expiredAt: new Date(now.getTime() + 25 * DAY).toISOString(),
        periodStartedAt: periodStart.toISOString(),
      },
      now,
    );
    expect(result?.periodStartedAt.getTime()).toBe(periodStart.getTime());
  });
});

describe("getPeriodEnd", () => {
  it("menambahkan 30 hari dari awal periode", () => {
    const start = new Date("2026-12-01T00:00:00.000Z");
    expect(getPeriodEnd(start).toISOString()).toBe("2026-12-31T00:00:00.000Z");
  });
});

describe("batas paket", () => {
  it("Starter tidak punya soal campuran dan Sulit, Pro punya", () => {
    expect(PLANS.starter.mixedQuestionTypes).toBe(false);
    expect(PLANS.starter.hardDifficulty).toBe(false);
    expect(PLANS.pro.mixedQuestionTypes).toBe(true);
    expect(PLANS.pro.hardDifficulty).toBe(true);
  });

  it("nilai kuota sesuai tabel paket", () => {
    expect(PLANS.starter.generatePerPeriod).toBe(15);
    expect(PLANS.starter.maxQuestionsPerGenerate).toBe(20);
    expect(PLANS.pro.generatePerPeriod).toBe(60);
    expect(PLANS.pro.maxQuestionsPerGenerate).toBe(30);
  });

  it("Enterprise tidak punya checkout dan batas angkanya belum ditentukan", () => {
    expect(PLANS.enterprise.checkout).toBe(false);
    expect(PLANS.enterprise.generatePerPeriod).toBeNull();
    expect(isCheckoutPlanId("enterprise")).toBe(false);
  });

  it("hanya Starter dan Pro yang bisa dipilih di checkout", () => {
    expect(isCheckoutPlanId("starter")).toBe(true);
    expect(isCheckoutPlanId("pro")).toBe(true);
    expect(isCheckoutPlanId("free")).toBe(false);
  });
});

describe("planHasFeature", () => {
  it("fitur kisi-kisi, remedial, pemeriksaan kertas, dan asisten hanya untuk Pro", () => {
    for (const feature of ["kisiKisi", "remedial", "paperCheck", "asisten"] as const) {
      expect(planHasFeature(PLANS.pro, feature)).toBe(true);
      expect(planHasFeature(PLANS.starter, feature)).toBe(false);
    }
  });
});
