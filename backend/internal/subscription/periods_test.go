package subscription

import (
	"testing"
	"time"
)

const day = 24 * time.Hour

func period(id int64, code PlanCode, start, end time.Time) Period {
	return Period{ID: id, PlanCode: code, StartsAt: start, EndsAt: end}
}

func mustPlan(t *testing.T, code PlanCode) Plan {
	t.Helper()
	p, ok := GetPlan(code)
	if !ok {
		t.Fatalf("paket %s tidak ada", code)
	}
	return p
}

func TestPurchaseWindowNoActivePlanStartsNow(t *testing.T) {
	w := PurchaseWindow(nil, mustPlan(t, StarterWeekly), now)
	if w.Kind != PurchaseNew || !w.StartsAt.Equal(now) || !w.EndsAt.Equal(now.Add(7*day)) || w.CutActive {
		t.Fatalf("window = %+v", w)
	}
	w = PurchaseWindow(nil, mustPlan(t, ProMonthly), now)
	if !w.EndsAt.Equal(now.Add(30 * day)) {
		t.Fatalf("pro bulanan berakhir %v", w.EndsAt)
	}
}

func TestPurchaseWindowIgnoresExpiredPeriods(t *testing.T) {
	old := period(1, ProMonthly, now.Add(-40*day), now.Add(-10*day))
	w := PurchaseWindow([]Period{old}, mustPlan(t, StarterWeekly), now)
	if w.Kind != PurchaseNew || !w.StartsAt.Equal(now) {
		t.Fatalf("window = %+v", w)
	}
}

func TestPurchaseWindowSameTierExtendsFromLastEnd(t *testing.T) {
	end := now.Add(3 * day)
	active := period(1, ProWeekly, now.Add(-4*day), end)
	w := PurchaseWindow([]Period{active}, mustPlan(t, ProWeekly), now)
	if w.Kind != PurchaseExtend || w.CutActive || !w.StartsAt.Equal(end) || !w.EndsAt.Equal(end.Add(7*day)) {
		t.Fatalf("window = %+v", w)
	}
}

func TestPurchaseWindowSameTierDifferentCadenceExtends(t *testing.T) {
	end := now.Add(10 * day)
	active := period(1, StarterMonthly, now.Add(-20*day), end)
	w := PurchaseWindow([]Period{active}, mustPlan(t, StarterWeekly), now)
	if w.Kind != PurchaseExtend || !w.StartsAt.Equal(end) || !w.EndsAt.Equal(end.Add(7*day)) {
		t.Fatalf("window = %+v", w)
	}
}

func TestPurchaseWindowUpgradeStartsNowAndCutsActive(t *testing.T) {
	active := period(7, StarterMonthly, now.Add(-10*day), now.Add(20*day))
	w := PurchaseWindow([]Period{active}, mustPlan(t, ProWeekly), now)
	if w.Kind != PurchaseUpgrade || !w.CutActive || !w.StartsAt.Equal(now) || !w.EndsAt.Equal(now.Add(7*day)) {
		t.Fatalf("window = %+v", w)
	}
	if w.ActiveID == nil || *w.ActiveID != 7 || w.ReplacesTier == nil || *w.ReplacesTier != TierStarter {
		t.Fatalf("periode lama tidak tercatat: %+v", w)
	}
}

func TestPurchaseWindowDowngradeIsAnExtension(t *testing.T) {
	end := now.Add(5 * day)
	active := period(1, ProMonthly, now.Add(-25*day), end)
	w := PurchaseWindow([]Period{active}, mustPlan(t, StarterWeekly), now)
	if w.Kind != PurchaseExtend || w.CutActive || !w.StartsAt.Equal(end) || !w.EndsAt.Equal(end.Add(7*day)) {
		t.Fatalf("window = %+v", w)
	}
}

func TestPurchaseWindowQueuesAfterTheLastQueuedPeriod(t *testing.T) {
	activeEnd := now.Add(2 * day)
	queuedEnd := activeEnd.Add(7 * day)
	periods := []Period{
		period(1, ProWeekly, now.Add(-5*day), activeEnd),
		period(2, ProWeekly, activeEnd, queuedEnd),
	}
	w := PurchaseWindow(periods, mustPlan(t, ProWeekly), now)
	if !w.StartsAt.Equal(queuedEnd) || !w.EndsAt.Equal(queuedEnd.Add(7*day)) {
		t.Fatalf("window = %+v", w)
	}
}

func TestActiveAndNextPeriod(t *testing.T) {
	activeEnd := now.Add(2 * day)
	periods := []Period{
		period(1, ProWeekly, now.Add(-5*day), activeEnd),
		period(2, StarterWeekly, activeEnd, activeEnd.Add(7*day)),
	}
	if a := ActivePeriod(periods, now); a == nil || a.ID != 1 {
		t.Fatalf("periode aktif = %+v", a)
	}
	if n := NextPeriod(periods, now); n == nil || n.ID != 2 {
		t.Fatalf("periode berikutnya = %+v", n)
	}
	if ActivePeriod(periods, now.Add(30*day)) != nil {
		t.Fatalf("tidak ada periode aktif setelah semua berakhir")
	}
}

func TestZeroLengthPeriodsAreIgnored(t *testing.T) {
	cut := period(1, StarterMonthly, now.Add(5*day), now.Add(5*day))
	w := PurchaseWindow([]Period{cut}, mustPlan(t, ProWeekly), now)
	if w.Kind != PurchaseNew || !w.StartsAt.Equal(now) {
		t.Fatalf("window = %+v", w)
	}
	if NextPeriod([]Period{cut}, now) != nil {
		t.Fatalf("periode kosong tidak boleh jadi periode berikutnya")
	}
}
