package subscription

import (
	"testing"
	"time"
)

var now = time.Date(2026, 12, 9, 0, 0, 0, 0, time.UTC)

func at(d time.Duration) *time.Time {
	t := now.Add(d)
	return &t
}

func TestLegacyPremiumStatusIsNotActive(t *testing.T) {
	if a := ActiveSubscription(Snapshot{Status: "premium", ExpiredAt: at(24 * time.Hour)}, now); a != nil {
		t.Fatalf("status premium lama seharusnya tidak aktif")
	}
}

func TestExpiredPlanIsNotActive(t *testing.T) {
	if a := ActiveSubscription(Snapshot{Status: "pro", ExpiredAt: at(-time.Hour)}, now); a != nil {
		t.Fatalf("paket kedaluwarsa seharusnya tidak aktif")
	}
}

func TestMissingExpiryIsNotActive(t *testing.T) {
	if a := ActiveSubscription(Snapshot{Status: "starter"}, now); a != nil {
		t.Fatalf("paket tanpa tanggal berakhir seharusnya tidak aktif")
	}
}

func TestPeriodFallsBackToThirtyDaysBeforeExpiry(t *testing.T) {
	expiry := at(10 * 24 * time.Hour)
	a := ActiveSubscription(Snapshot{Status: "starter", ExpiredAt: expiry}, now)
	if a == nil {
		t.Fatal("paket seharusnya aktif")
	}
	want := expiry.AddDate(0, 0, -PeriodDays)
	if !a.PeriodStartedAt.Equal(want) {
		t.Fatalf("periode = %v, want %v", a.PeriodStartedAt, want)
	}
}

func TestStoredPeriodStartIsUsed(t *testing.T) {
	start := now.Add(-5 * 24 * time.Hour)
	a := ActiveSubscription(Snapshot{Status: "pro", ExpiredAt: at(25 * 24 * time.Hour), PeriodStartedAt: &start}, now)
	if a == nil || !a.PeriodStartedAt.Equal(start) {
		t.Fatalf("periode tersimpan tidak dipakai")
	}
}

func TestPlanLimitsMatchPRD(t *testing.T) {
	starter, _ := GetPlan(PlanStarter)
	pro, _ := GetPlan(PlanPro)
	if *starter.GeneratePerPeriod != 15 || *starter.MaxQuestionsPerGenerate != 20 {
		t.Errorf("batas Starter tidak sesuai PRD")
	}
	if *pro.GeneratePerPeriod != 60 || *pro.MaxQuestionsPerGenerate != 30 {
		t.Errorf("batas Pro tidak sesuai PRD")
	}
	if starter.MixedQuestionTypes || starter.HardDifficulty {
		t.Errorf("Starter tidak boleh punya soal campuran atau Sulit")
	}
}

func TestOnlyStarterAndProAreCheckout(t *testing.T) {
	if !IsCheckoutPlanID("starter") || !IsCheckoutPlanID("pro") {
		t.Errorf("starter dan pro harus bisa checkout")
	}
	if IsCheckoutPlanID("enterprise") || IsCheckoutPlanID("free") {
		t.Errorf("enterprise dan free tidak boleh checkout")
	}
}

func TestPeriodEndAddsThirtyDays(t *testing.T) {
	start := time.Date(2026, 12, 1, 0, 0, 0, 0, time.UTC)
	if got := PeriodEnd(start); !got.Equal(time.Date(2026, 12, 31, 0, 0, 0, 0, time.UTC)) {
		t.Fatalf("PeriodEnd = %v", got)
	}
}
