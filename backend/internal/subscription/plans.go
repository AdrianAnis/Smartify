package subscription

import "time"

const PeriodDays = 30

type PlanID string

const (
	PlanStarter    PlanID = "starter"
	PlanPro        PlanID = "pro"
	PlanEnterprise PlanID = "enterprise"
)

type Plan struct {
	ID                       PlanID
	Name                     string
	PriceIDR                 *int
	Checkout                 bool
	GeneratePerPeriod        *int
	MaxQuestionsPerGenerate  *int
	MixedQuestionTypes       bool
	HardDifficulty           bool
	Remedial                 bool
	KisiKisi                 bool
	ChatbotMessagesPerPeriod *int
	PaperChecksPerPeriod     *int
}

func intPtr(v int) *int { return &v }

var plans = map[PlanID]Plan{
	PlanStarter: {
		ID: PlanStarter, Name: "Starter", PriceIDR: intPtr(49000), Checkout: true,
		GeneratePerPeriod: intPtr(15), MaxQuestionsPerGenerate: intPtr(20),
		ChatbotMessagesPerPeriod: intPtr(0), PaperChecksPerPeriod: intPtr(0),
	},
	PlanPro: {
		ID: PlanPro, Name: "Pro", PriceIDR: intPtr(149000), Checkout: true,
		GeneratePerPeriod: intPtr(60), MaxQuestionsPerGenerate: intPtr(30),
		MixedQuestionTypes: true, HardDifficulty: true, Remedial: true, KisiKisi: true,
		ChatbotMessagesPerPeriod: intPtr(300), PaperChecksPerPeriod: intPtr(100),
	},
	PlanEnterprise: {
		ID: PlanEnterprise, Name: "Enterprise",
		MixedQuestionTypes: true, HardDifficulty: true, Remedial: true, KisiKisi: true,
	},
}

func GetPlan(id PlanID) (Plan, bool) {
	p, ok := plans[id]
	return p, ok
}

func IsPlanID(value string) bool {
	_, ok := plans[PlanID(value)]
	return ok
}

func IsCheckoutPlanID(value string) bool {
	p, ok := plans[PlanID(value)]
	return ok && p.Checkout
}

type Snapshot struct {
	Status          string
	ExpiredAt       *time.Time
	PeriodStartedAt *time.Time
}

type Active struct {
	Plan            Plan
	ExpiredAt       time.Time
	PeriodStartedAt time.Time
}

func ActiveSubscription(s Snapshot, now time.Time) *Active {
	if !IsPlanID(s.Status) || s.ExpiredAt == nil {
		return nil
	}
	if !s.ExpiredAt.After(now) {
		return nil
	}
	periodStart := s.ExpiredAt.AddDate(0, 0, -PeriodDays)
	if s.PeriodStartedAt != nil {
		periodStart = *s.PeriodStartedAt
	}
	plan := plans[PlanID(s.Status)]
	return &Active{Plan: plan, ExpiredAt: *s.ExpiredAt, PeriodStartedAt: periodStart}
}

func PeriodEnd(start time.Time) time.Time {
	return start.AddDate(0, 0, PeriodDays)
}
