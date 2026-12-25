package subscription

const (
	MonthlyDays    = 30
	WeeklyDays     = 7
	ServiceFeeRate = 100
)

type Tier string

const (
	TierStarter    Tier = "starter"
	TierPro        Tier = "pro"
	TierEnterprise Tier = "enterprise"
)

type PlanCode string

const (
	StarterMonthly PlanCode = "starter_monthly"
	StarterWeekly  PlanCode = "starter_weekly"
	ProMonthly     PlanCode = "pro_monthly"
	ProWeekly      PlanCode = "pro_weekly"
	Enterprise     PlanCode = "enterprise"
)

type Plan struct {
	Code                    PlanCode
	Tier                    Tier
	Name                    string
	Cadence                 string
	DurationDays            int
	PriceIDR                *int
	Checkout                bool
	GeneratePerPeriod       *int
	MaxQuestionsPerGenerate *int
	MixedQuestionTypes      bool
	HardDifficulty          bool
	Remedial                bool
	KisiKisi                bool
}

func intPtr(v int) *int { return &v }

var plans = map[PlanCode]Plan{
	StarterMonthly: {
		Code:                    "starter_monthly",
		Tier:                    TierStarter,
		Name:                    "Starter",
		Cadence:                 "monthly",
		DurationDays:            30,
		PriceIDR:                intPtr(49000),
		Checkout:                true,
		GeneratePerPeriod:       intPtr(15),
		MaxQuestionsPerGenerate: intPtr(20),
	},
	StarterWeekly: {
		Code:                    "starter_weekly",
		Tier:                    TierStarter,
		Name:                    "Starter Mingguan",
		Cadence:                 "weekly",
		DurationDays:            7,
		PriceIDR:                intPtr(15000),
		Checkout:                true,
		GeneratePerPeriod:       intPtr(4),
		MaxQuestionsPerGenerate: intPtr(20),
	},
	ProMonthly: {
		Code:                    "pro_monthly",
		Tier:                    TierPro,
		Name:                    "Pro",
		Cadence:                 "monthly",
		DurationDays:            30,
		PriceIDR:                intPtr(149000),
		Checkout:                true,
		GeneratePerPeriod:       intPtr(60),
		MaxQuestionsPerGenerate: intPtr(30),
		MixedQuestionTypes:      true,
		HardDifficulty:          true,
		Remedial:                true,
		KisiKisi:                true,
	},
	ProWeekly: {
		Code:                    "pro_weekly",
		Tier:                    TierPro,
		Name:                    "Pro Mingguan",
		Cadence:                 "weekly",
		DurationDays:            7,
		PriceIDR:                intPtr(45000),
		Checkout:                true,
		GeneratePerPeriod:       intPtr(14),
		MaxQuestionsPerGenerate: intPtr(30),
		MixedQuestionTypes:      true,
		HardDifficulty:          true,
		Remedial:                true,
		KisiKisi:                true,
	},
	Enterprise: {
		Code:               "enterprise",
		Tier:               TierEnterprise,
		Name:               "Enterprise",
		Cadence:            "monthly",
		DurationDays:       30,
		MixedQuestionTypes: true,
		HardDifficulty:     true,
		Remedial:           true,
		KisiKisi:           true,
	},
}

func GetPlan(code PlanCode) (Plan, bool) {
	p, ok := plans[code]
	return p, ok
}

func IsPlanCode(value string) bool {
	_, ok := plans[PlanCode(value)]
	return ok
}

func IsCheckoutPlanCode(value string) bool {
	p, ok := plans[PlanCode(value)]
	return ok && p.Checkout
}

func Rank(tier Tier) int {
	switch tier {
	case TierStarter:
		return 1
	case TierPro:
		return 2
	case TierEnterprise:
		return 3
	}
	return 0
}

type Quote struct {
	PriceIDR      int
	ServiceFeeIDR int
	TotalIDR      int
}

func QuoteFor(code PlanCode) (Quote, bool) {
	p, ok := plans[code]
	if !ok || p.PriceIDR == nil {
		return Quote{}, false
	}
	fee := (*p.PriceIDR*ServiceFeeRate + 5000) / 10000
	return Quote{PriceIDR: *p.PriceIDR, ServiceFeeIDR: fee, TotalIDR: *p.PriceIDR + fee}, true
}
