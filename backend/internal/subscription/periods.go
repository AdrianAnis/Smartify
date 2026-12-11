package subscription

import (
	"context"
	"fmt"
	"net/url"
	"time"

	"smartify/backend/internal/supabase"
)

type Period struct {
	ID       int64     `json:"id"`
	PlanCode PlanCode  `json:"plan_code"`
	StartsAt time.Time `json:"starts_at"`
	EndsAt   time.Time `json:"ends_at"`
}

func (p Period) Plan() Plan {
	plan, _ := GetPlan(p.PlanCode)
	return plan
}

func (p Period) covers(now time.Time) bool {
	return !p.StartsAt.After(now) && p.EndsAt.After(now)
}

func LoadPeriods(ctx context.Context, db *supabase.Client, userID int64, now time.Time) ([]Period, error) {
	var periods []Period
	query := url.Values{
		"select":  {"id,plan_code,starts_at,ends_at"},
		"user_id": {fmt.Sprintf("eq.%d", userID)},
		"ends_at": {"gt." + now.UTC().Format(time.RFC3339Nano)},
		"order":   {"starts_at.asc"},
	}
	if err := db.Select(ctx, "subscription_periods", query, &periods); err != nil {
		return nil, err
	}
	return periods, nil
}

func ActivePeriod(periods []Period, now time.Time) *Period {
	var active *Period
	for i := range periods {
		if periods[i].covers(now) && (active == nil || periods[i].EndsAt.After(active.EndsAt)) {
			active = &periods[i]
		}
	}
	return active
}

func NextPeriod(periods []Period, now time.Time) *Period {
	var next *Period
	for i := range periods {
		if periods[i].StartsAt.After(now) && periods[i].EndsAt.After(periods[i].StartsAt) &&
			(next == nil || periods[i].StartsAt.Before(next.StartsAt)) {
			next = &periods[i]
		}
	}
	return next
}

func lastEnd(periods []Period, now time.Time) *time.Time {
	var last *time.Time
	for i := range periods {
		if periods[i].EndsAt.After(now) && periods[i].EndsAt.After(periods[i].StartsAt) &&
			(last == nil || periods[i].EndsAt.After(*last)) {
			end := periods[i].EndsAt
			last = &end
		}
	}
	return last
}

type PurchaseKind string

const (
	PurchaseNew     PurchaseKind = "new"
	PurchaseExtend  PurchaseKind = "extend"
	PurchaseUpgrade PurchaseKind = "upgrade"
)

type Window struct {
	Kind         PurchaseKind
	StartsAt     time.Time
	EndsAt       time.Time
	CutActive    bool
	ActiveID     *int64
	LastEnd      *time.Time
	ReplacesTier *Tier
}

func PurchaseWindow(periods []Period, bought Plan, now time.Time) Window {
	duration := time.Duration(bought.DurationDays) * 24 * time.Hour
	active := ActivePeriod(periods, now)
	last := lastEnd(periods, now)

	window := Window{LastEnd: last}
	if active != nil {
		id := active.ID
		window.ActiveID = &id
	}

	switch {
	case active == nil && last == nil:
		window.Kind = PurchaseNew
		window.StartsAt = now
	case active == nil:
		window.Kind = PurchaseExtend
		window.StartsAt = *last
	case Rank(bought.Tier) > Rank(active.Plan().Tier):
		tier := active.Plan().Tier
		window.Kind = PurchaseUpgrade
		window.StartsAt = now
		window.CutActive = true
		window.ReplacesTier = &tier
	default:
		window.Kind = PurchaseExtend
		window.StartsAt = *last
	}
	window.EndsAt = window.StartsAt.Add(duration)
	return window
}
