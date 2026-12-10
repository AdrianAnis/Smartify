package httpapi

import (
	"fmt"
	"net/url"
	"time"

	"github.com/gofiber/fiber/v2"

	"smartify/backend/internal/auth"
	"smartify/backend/internal/subscription"
)

type periodUsage struct {
	Generations int
}

func (s *Server) generationsSince(c *fiber.Ctx, userID int64, start time.Time) (periodUsage, error) {
	var rows []struct {
		TotalSoal int `json:"total_soal"`
	}
	query := url.Values{
		"select":     {"total_soal"},
		"user_id":    {fmt.Sprintf("eq.%d", userID)},
		"created_at": {"gte." + start.UTC().Format(time.RFC3339Nano)},
	}
	if err := s.deps.DB.Select(c.Context(), "generation_logs", query, &rows); err != nil {
		return periodUsage{}, err
	}
	return periodUsage{Generations: len(rows)}, nil
}

type features struct {
	MixedQuestionTypes       bool `json:"mixedQuestionTypes"`
	HardDifficulty           bool `json:"hardDifficulty"`
	Remedial                 bool `json:"remedial"`
	KisiKisi                 bool `json:"kisiKisi"`
	ChatbotMessagesPerPeriod *int `json:"chatbotMessagesPerPeriod"`
	PaperChecksPerPeriod     *int `json:"paperChecksPerPeriod"`
}

type generation struct {
	Used      int  `json:"used"`
	Limit     *int `json:"limit"`
	Remaining *int `json:"remaining"`
}

type summary struct {
	PlanID       *string    `json:"planId"`
	PlanName     *string    `json:"planName"`
	ExpiredAt    *time.Time `json:"expiredAt"`
	PeriodEndsAt *time.Time `json:"periodEndsAt"`
	Generation   generation `json:"generation"`
	Features     features   `json:"features"`
}

func (s *Server) buildSummary(c *fiber.Ctx, user *auth.User) (summary, error) {
	active := subscription.ActiveSubscription(subscription.Snapshot{
		Status: user.SubscriptionStatus, ExpiredAt: user.ExpiredAt, PeriodStartedAt: user.PeriodStartedAt,
	}, time.Now())
	if active == nil {
		zero := 0
		return summary{Generation: generation{Limit: &zero, Remaining: &zero}}, nil
	}

	usage, err := s.generationsSince(c, user.UserID, active.PeriodStartedAt)
	if err != nil {
		return summary{}, err
	}

	plan := active.Plan
	id, name := string(plan.ID), plan.Name
	end := subscription.PeriodEnd(active.PeriodStartedAt)
	expired := active.ExpiredAt

	out := summary{
		PlanID: &id, PlanName: &name, ExpiredAt: &expired, PeriodEndsAt: &end,
		Generation: generation{Used: usage.Generations, Limit: plan.GeneratePerPeriod},
		Features: features{
			MixedQuestionTypes: plan.MixedQuestionTypes, HardDifficulty: plan.HardDifficulty,
			Remedial: plan.Remedial, KisiKisi: plan.KisiKisi,
			ChatbotMessagesPerPeriod: plan.ChatbotMessagesPerPeriod, PaperChecksPerPeriod: plan.PaperChecksPerPeriod,
		},
	}
	if plan.GeneratePerPeriod != nil {
		remaining := *plan.GeneratePerPeriod - usage.Generations
		if remaining < 0 {
			remaining = 0
		}
		out.Generation.Remaining = &remaining
	}
	return out, nil
}

func (s *Server) quota(c *fiber.Ctx) error {
	sum, err := s.buildSummary(c, currentUser(c))
	if err != nil {
		return err
	}
	return c.JSON(sum)
}

func (s *Server) billing(c *fiber.Ctx) error {
	user := currentUser(c)
	sum, err := s.buildSummary(c, user)
	if err != nil {
		return err
	}
	transactions, err := s.deps.Payments.ListOwn(c.Context(), user.UserID)
	if err != nil {
		return err
	}
	return c.JSON(fiber.Map{
		"planId": sum.PlanID, "planName": sum.PlanName, "expiredAt": sum.ExpiredAt,
		"periodEndsAt": sum.PeriodEndsAt, "generation": sum.Generation, "features": sum.Features,
		"transactions": transactions,
	})
}
