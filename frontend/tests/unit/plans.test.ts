import { describe, expect, it } from "vitest";
import {
  PLANS,
  PLAN_BY_CODE,
  PLAN_CODES,
  formatLongDate,
  getActiveSubscription,
  parseCheckoutParam,
  planCodeFor,
  planHasFeature,
  quoteFor,
  quotaExhaustedMessage,
  resolvePlan,
  serviceFee,
  weeklyEquivalent,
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

describe("biaya layanan dan total", () => {
  it("sesuai angka yang ditetapkan untuk keempat paket", () => {
    const expected = {
      starter_monthly: { fee: 490, total: 49490 },
      starter_weekly: { fee: 150, total: 15150 },
      pro_monthly: { fee: 1490, total: 150490 },
      pro_weekly: { fee: 450, total: 45450 },
    } as const;
    for (const code of PLAN_CODES) {
      const quote = quoteFor(code);
      expect(quote.serviceFeeIdr).toBe(expected[code].fee);
      expect(quote.totalIdr).toBe(expected[code].total);
      expect(quote.priceIdr + quote.serviceFeeIdr).toBe(quote.totalIdr);
    }
  });

  it("membulatkan biaya layanan ke rupiah terdekat", () => {
    expect(serviceFee(1250)).toBe(13);
    expect(serviceFee(1249)).toBe(12);
  });

  it("enterprise tidak punya harga untuk ditagih", () => {
    expect(PLAN_BY_CODE.enterprise.checkout).toBe(false);
    expect(PLAN_BY_CODE.enterprise.priceIdr).toBeNull();
  });
});

describe("setara per minggu", () => {
  it("dibulatkan ke ratusan terdekat", () => {
    expect(weeklyEquivalent(49000)).toBe(11400);
    expect(weeklyEquivalent(149000)).toBe(34800);
  });
});

describe("tabel kuota per kode paket", () => {
  it("sama dengan tabel yang ditetapkan", () => {
    const table = {
      starter_monthly: { days: 30, generate: 15, soal: 20, chatbot: 0, paper: 0, pro: false },
      starter_weekly: { days: 7, generate: 4, soal: 20, chatbot: 0, paper: 0, pro: false },
      pro_monthly: { days: 30, generate: 60, soal: 30, chatbot: 300, paper: 100, pro: true },
      pro_weekly: { days: 7, generate: 14, soal: 30, chatbot: 70, paper: 25, pro: true },
    } as const;
    for (const code of PLAN_CODES) {
      const plan = PLAN_BY_CODE[code];
      expect(plan.durationDays).toBe(table[code].days);
      expect(plan.generatePerPeriod).toBe(table[code].generate);
      expect(plan.maxQuestionsPerGenerate).toBe(table[code].soal);
      expect(plan.chatbotMessagesPerPeriod).toBe(table[code].chatbot);
      expect(plan.paperChecksPerPeriod).toBe(table[code].paper);
      expect(plan.remedial).toBe(table[code].pro);
      expect(plan.kisiKisi).toBe(table[code].pro);
      expect(plan.mixedQuestionTypes).toBe(table[code].pro);
      expect(plan.hardDifficulty).toBe(table[code].pro);
    }
  });

  it("paket mingguan Starter tidak punya fitur Pro", () => {
    for (const feature of ["kisiKisi", "remedial", "paperCheck", "asisten"] as const) {
      expect(planHasFeature(PLAN_BY_CODE.starter_weekly, feature)).toBe(false);
      expect(planHasFeature(PLAN_BY_CODE.pro_weekly, feature)).toBe(true);
    }
  });

  it("planCodeFor menggabungkan tingkat dan jenis paket", () => {
    expect(planCodeFor("pro", "weekly")).toBe("pro_weekly");
    expect(planCodeFor("starter", "monthly")).toBe("starter_monthly");
  });
});

describe("kuota per periode aktif", () => {
  it("membaca kuota mingguan dari kode paket di periode yang sedang berjalan", () => {
    const start = new Date(now.getTime() - 2 * DAY);
    const result = getActiveSubscription(
      {
        subscriptionStatus: "pro_weekly",
        expiredAt: new Date(start.getTime() + 7 * DAY).toISOString(),
        periodStartedAt: start.toISOString(),
      },
      now,
    );
    expect(result?.plan.generatePerPeriod).toBe(14);
    expect(result?.periodStartedAt.toISOString()).toBe(start.toISOString());
  });

  it("memperkirakan awal periode dari durasi paket jika tidak dicatat", () => {
    const result = getActiveSubscription(
      { subscriptionStatus: "starter_weekly", expiredAt: new Date(now.getTime() + 3 * DAY).toISOString(), periodStartedAt: null },
      now,
    );
    expect(result?.periodStartedAt.getTime()).toBe(now.getTime() + 3 * DAY - 7 * DAY);
  });

  it("nilai tingkat lama tetap dibaca sebagai paket bulanan", () => {
    expect(resolvePlan("pro")?.code).toBe("pro_monthly");
    expect(resolvePlan("free")).toBeNull();
    expect(resolvePlan("pro_yearly")).toBeNull();
  });
});

describe("pesan kuota habis", () => {
  it("menyebut pemakaian dan kapan kuota baru tersedia", () => {
    const expiredAt = new Date("2026-12-19T16:59:00.000Z");
    const message = quotaExhaustedMessage(
      "generate",
      { plan: PLAN_BY_CODE.pro_weekly, expiredAt, periodStartedAt: new Date("2026-12-12T17:00:00.000Z") },
      14,
      14,
    );
    expect(message).toBe("Kuota generate minggu ini sudah habis (14 dari 14). Kuota baru tersedia pada Sabtu, 19 Desember 2026.");
    expect(formatLongDate(expiredAt)).toBe("Sabtu, 19 Desember 2026");
  });
});

describe("parseCheckoutParam", () => {
  it("menerima kode paket yang terdaftar", () => {
    expect(parseCheckoutParam("pro_weekly")).toBe("pro_weekly");
    expect(parseCheckoutParam("starter_monthly")).toBe("starter_monthly");
  });

  it("tautan lama starter dan pro dianggap paket bulanan", () => {
    expect(parseCheckoutParam("pro")).toBe("pro_monthly");
    expect(parseCheckoutParam("starter")).toBe("starter_monthly");
  });

  it("menolak enterprise dan kode tak dikenal", () => {
    for (const value of ["enterprise", "pro_yearly", "", undefined, null, 5]) {
      expect(parseCheckoutParam(value)).toBeNull();
    }
  });
});
