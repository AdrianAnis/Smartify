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

func TestPlanTableMatchesSpec(t *testing.T) {
	type row struct {
		days, generate, soal, chatbot, paper int
		price                                int
		pro                                  bool
	}
	want := map[PlanCode]row{
		StarterMonthly: {30, 15, 20, 0, 0, 49000, false},
		StarterWeekly:  {7, 4, 20, 0, 0, 15000, false},
		ProMonthly:     {30, 60, 30, 300, 100, 149000, true},
		ProWeekly:      {7, 14, 30, 70, 25, 45000, true},
	}
	for code, w := range want {
		p, ok := GetPlan(code)
		if !ok {
			t.Fatalf("%s tidak ada", code)
		}
		if p.DurationDays != w.days || *p.GeneratePerPeriod != w.generate || *p.MaxQuestionsPerGenerate != w.soal ||
			*p.ChatbotMessagesPerPeriod != w.chatbot || *p.PaperChecksPerPeriod != w.paper || *p.PriceIDR != w.price {
			t.Errorf("%s tidak sesuai tabel", code)
		}
		if p.Remedial != w.pro || p.KisiKisi != w.pro || p.MixedQuestionTypes != w.pro || p.HardDifficulty != w.pro {
			t.Errorf("%s fitur Pro tidak sesuai", code)
		}
	}
}

func TestQuoteFor(t *testing.T) {
	want := map[PlanCode][2]int{
		StarterMonthly: {490, 49490},
		StarterWeekly:  {150, 15150},
		ProMonthly:     {1490, 150490},
		ProWeekly:      {450, 45450},
	}
	for code, w := range want {
		q, ok := QuoteFor(code)
		if !ok || q.ServiceFeeIDR != w[0] || q.TotalIDR != w[1] {
			t.Errorf("%s = %+v, want fee %d total %d", code, q, w[0], w[1])
		}
	}
	if _, ok := QuoteFor(Enterprise); ok {
		t.Errorf("enterprise tidak boleh punya tagihan")
	}
	if _, ok := QuoteFor("pro_yearly"); ok {
		t.Errorf("kode tak dikenal harus ditolak")
	}
}

func TestOnlyListedCodesAreCheckout(t *testing.T) {
	for _, code := range []string{"starter_monthly", "starter_weekly", "pro_monthly", "pro_weekly"} {
		if !IsCheckoutPlanCode(code) {
			t.Errorf("%s harus bisa checkout", code)
		}
	}
	for _, code := range []string{"enterprise", "free", "starter", "pro", "pro_yearly", ""} {
		if IsCheckoutPlanCode(code) {
			t.Errorf("%s tidak boleh checkout", code)
		}
	}
}
