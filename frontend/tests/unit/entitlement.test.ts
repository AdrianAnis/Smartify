import { describe, expect, it } from "vitest";
import { pickActiveEntitlement, type PeriodRow } from "@/lib/subscription/entitlement";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-11T03:00:00.000Z");

function row(code: string, startDays: number, endDays: number): PeriodRow {
  return {
    plan_code: code,
    starts_at: new Date(now.getTime() + startDays * DAY).toISOString(),
    ends_at: new Date(now.getTime() + endDays * DAY).toISOString(),
  };
}

describe("pickActiveEntitlement", () => {
  it("memakai periode yang meliputi waktu sekarang", () => {
    const result = pickActiveEntitlement([row("pro_weekly", -2, 5)], now);
    expect(result?.subscriptionStatus).toBe("pro_weekly");
    expect(result?.expiredAt).toBe(new Date(now.getTime() + 5 * DAY).toISOString());
    expect(result?.periodStartedAt).toBe(new Date(now.getTime() - 2 * DAY).toISOString());
  });

  it("tidak mengaktifkan periode yang belum mulai", () => {
    expect(pickActiveEntitlement([row("pro_weekly", 3, 10)], now)).toBeNull();
  });

  it("mengabaikan periode yang sudah berakhir", () => {
    expect(pickActiveEntitlement([row("pro_monthly", -40, -10)], now)).toBeNull();
    expect(pickActiveEntitlement([row("pro_monthly", -7, 0)], now)).toBeNull();
  });

  it("pindah ke periode berikutnya saat periode aktif berakhir", () => {
    const rows = [row("pro_weekly", -5, 2), row("starter_weekly", 2, 9)];
    expect(pickActiveEntitlement(rows, now)?.subscriptionStatus).toBe("pro_weekly");
    const later = new Date(now.getTime() + 3 * DAY);
    expect(pickActiveEntitlement(rows, later)?.subscriptionStatus).toBe("starter_weekly");
  });

  it("periode yang dipotong saat naik paket tidak lagi aktif", () => {
    const cut = { ...row("starter_monthly", -10, -10), ends_at: new Date(now.getTime() - 1000).toISOString() };
    const rows = [cut, row("pro_weekly", -0.001, 7)];
    expect(pickActiveEntitlement(rows, now)?.subscriptionStatus).toBe("pro_weekly");
  });

  it("menolak kode paket yang tidak dikenal", () => {
    expect(pickActiveEntitlement([row("premium", -1, 5)], now)).toBeNull();
    expect(pickActiveEntitlement([row("free", -1, 5)], now)).toBeNull();
  });

  it("enterprise dikenali", () => {
    expect(pickActiveEntitlement([row("enterprise", -1, 30)], now)?.subscriptionStatus).toBe("enterprise");
  });
});
