package httpapi

import (
	"fmt"
	"net/url"
	"time"

	"github.com/gofiber/fiber/v2"

	"smartify/backend/internal/auth"
	"smartify/backend/internal/subscription"
)

func (s *Server) countSince(c *fiber.Ctx, table string, query url.Values) (int, error) {
	var rows []map[string]any
	if err := s.deps.DB.Select(c.Context(), table, query, &rows); err != nil {
		return 0, err
	}
	return len(rows), nil
}

func (s *Server) generationsSince(c *fiber.Ctx, userID int64, start time.Time) (int, error) {
	return s.countSince(c, "generation_logs", url.Values{
		"select":     {"log_id"},
		"user_id":    {fmt.Sprintf("eq.%d", userID)},
		"created_at": {"gte." + start.UTC().Format(time.RFC3339Nano)},
	})
}

func (s *Server) chatbotSince(c *fiber.Ctx, userID int64, start time.Time) (int, error) {
	return s.countSince(c, "pemakaian_asisten", url.Values{
		"select":    {"pemakaian_id"},
		"guru_id":   {fmt.Sprintf("eq.%d", userID)},
		"dibuat_at": {"gte." + start.UTC().Format(time.RFC3339Nano)},
	})
}

func (s *Server) paperSince(c *fiber.Ctx, userID int64, start time.Time) (int, error) {
	return s.countSince(c, "lembar_jawaban", url.Values{
		"select":                     {"lembar_id,pemeriksaan_kertas!inner(guru_id)"},
		"pemeriksaan_kertas.guru_id": {fmt.Sprintf("eq.%d", userID)},
		"diproses_at":                {"gte." + start.UTC().Format(time.RFC3339Nano)},
	})
}

func quotaOf(limit *int, used int) generation {
	out := generation{Used: used, Limit: limit}
	if limit != nil {
		remaining := *limit - used
		if remaining < 0 {
			remaining = 0
		}
		out.Remaining = &remaining
	}
	return out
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

type nextPeriod struct {
	PlanCode string    `json:"planCode"`
	PlanName string    `json:"planName"`
	StartsAt time.Time `json:"startsAt"`
}

type summary struct {
	PlanID       *string     `json:"planId"`
	PlanCode     *string     `json:"planCode"`
	PlanName     *string     `json:"planName"`
	Cadence      *string     `json:"cadence"`
	StartedAt    *time.Time  `json:"periodStartedAt"`
	ExpiredAt    *time.Time  `json:"expiredAt"`
	PeriodEndsAt *time.Time  `json:"periodEndsAt"`
	Next         *nextPeriod `json:"next"`
	Generation   generation  `json:"generation"`
	Chatbot      generation  `json:"chatbot"`
	Paper        generation  `json:"paper"`
	Features     features    `json:"features"`
}

func (s *Server) buildSummary(c *fiber.Ctx, user *auth.User) (summary, error) {
	now := time.Now()
	periods, err := subscription.LoadPeriods(c.Context(), s.deps.DB, user.UserID, now)
	if err != nil {
		return summary{}, err
	}
	active := subscription.ActivePeriod(periods, now)
	if active == nil {
		zero := 0
		return summary{Generation: generation{Limit: &zero, Remaining: &zero}}, nil
	}

	generations, err := s.generationsSince(c, user.UserID, active.StartsAt)
	if err != nil {
		return summary{}, err
	}
	chatbot, paper := 0, 0
	if limit := active.Plan().ChatbotMessagesPerPeriod; limit != nil && *limit > 0 {
		if chatbot, err = s.chatbotSince(c, user.UserID, active.StartsAt); err != nil {
			return summary{}, err
		}
	}
	if limit := active.Plan().PaperChecksPerPeriod; limit != nil && *limit > 0 {
		if paper, err = s.paperSince(c, user.UserID, active.StartsAt); err != nil {
			return summary{}, err
		}
	}

	plan := active.Plan()
	tier, code, name, cadence := string(plan.Tier), string(plan.Code), plan.Name, plan.Cadence
	started, ends := active.StartsAt, active.EndsAt

	out := summary{
		PlanID: &tier, PlanCode: &code, PlanName: &name, Cadence: &cadence,
		StartedAt: &started, ExpiredAt: &ends, PeriodEndsAt: &ends,
		Generation: quotaOf(plan.GeneratePerPeriod, generations),
		Chatbot:    quotaOf(plan.ChatbotMessagesPerPeriod, chatbot),
		Paper:      quotaOf(plan.PaperChecksPerPeriod, paper),
		Features: features{
			MixedQuestionTypes: plan.MixedQuestionTypes, HardDifficulty: plan.HardDifficulty,
			Remedial: plan.Remedial, KisiKisi: plan.KisiKisi,
			ChatbotMessagesPerPeriod: plan.ChatbotMessagesPerPeriod, PaperChecksPerPeriod: plan.PaperChecksPerPeriod,
		},
	}
	if next := subscription.NextPeriod(periods, now); next != nil {
		nextPlan := next.Plan()
		out.Next = &nextPeriod{PlanCode: string(nextPlan.Code), PlanName: nextPlan.Name, StartsAt: next.StartsAt}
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
		"planId": sum.PlanID, "planCode": sum.PlanCode, "planName": sum.PlanName, "cadence": sum.Cadence,
		"periodStartedAt": sum.StartedAt, "expiredAt": sum.ExpiredAt, "periodEndsAt": sum.PeriodEndsAt,
		"next": sum.Next, "generation": sum.Generation, "chatbot": sum.Chatbot, "paper": sum.Paper, "features": sum.Features,
		"transactions": transactions,
	})
}
