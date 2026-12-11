package reminder

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"strings"
	"time"

	"smartify/backend/internal/idtime"
	"smartify/backend/internal/subscription"
	"smartify/backend/internal/supabase"
)

const (
	weeklyLead  = 24 * time.Hour
	monthlyLead = 72 * time.Hour
	scanWindow  = monthlyLead
)

type Sender interface {
	SendRenewalReminderEmail(ctx context.Context, email, nama, planName, endsAt, renewURL string) error
}

type Service struct {
	db     *supabase.Client
	mail   Sender
	appURL string
	now    func() time.Time
}

func New(db *supabase.Client, mail Sender, appURL string) *Service {
	return &Service{db: db, mail: mail, appURL: strings.TrimRight(appURL, "/"), now: time.Now}
}

type endingPeriod struct {
	subscription.Period
	UserID int64 `json:"user_id"`
}

func leadFor(plan subscription.Plan) time.Duration {
	switch plan.Cadence {
	case "weekly":
		return weeklyLead
	case "monthly":
		if plan.Tier == subscription.TierEnterprise {
			return 0
		}
		return monthlyLead
	}
	return 0
}

func (s *Service) Run(ctx context.Context) (int, error) {
	now := s.now()
	var periods []endingPeriod
	query := url.Values{
		"select":    {"id,user_id,plan_code,starts_at,ends_at"},
		"starts_at": {"lte." + now.UTC().Format(time.RFC3339Nano)},
		"ends_at": {
			"gt." + now.UTC().Format(time.RFC3339Nano),
			"lte." + now.Add(scanWindow).UTC().Format(time.RFC3339Nano),
		},
	}
	if err := s.db.Select(ctx, "subscription_periods", query, &periods); err != nil {
		return 0, err
	}

	sent := 0
	for _, p := range periods {
		lead := leadFor(p.Plan())
		if lead == 0 || p.EndsAt.After(now.Add(lead)) {
			continue
		}
		ok, err := s.remind(ctx, p)
		if err != nil {
			log.Printf("pengingat paket periode %d gagal: %v", p.ID, err)
			continue
		}
		if ok {
			sent++
		}
	}
	return sent, nil
}

func (s *Service) renewed(ctx context.Context, p endingPeriod) (bool, error) {
	var later []subscription.Period
	query := url.Values{
		"select":    {"id,plan_code,starts_at,ends_at"},
		"user_id":   {fmt.Sprintf("eq.%d", p.UserID)},
		"starts_at": {"gte." + p.EndsAt.UTC().Format(time.RFC3339Nano)},
		"limit":     {"5"},
	}
	if err := s.db.Select(ctx, "subscription_periods", query, &later); err != nil {
		return false, err
	}
	for _, l := range later {
		if l.EndsAt.After(l.StartsAt) {
			return true, nil
		}
	}
	return false, nil
}

func (s *Service) remind(ctx context.Context, p endingPeriod) (bool, error) {
	renewed, err := s.renewed(ctx, p)
	if err != nil || renewed {
		return false, err
	}

	claim := map[string]any{"period_id": p.ID}
	if err := s.db.Insert(ctx, "subscription_reminders", claim, nil); err != nil {
		var apiErr *supabase.APIError
		if errors.As(err, &apiErr) && apiErr.Status == http.StatusConflict {
			return false, nil
		}
		return false, err
	}

	if err := s.deliver(ctx, p); err != nil {
		release := url.Values{"period_id": {fmt.Sprintf("eq.%d", p.ID)}}
		if delErr := s.db.Delete(ctx, "subscription_reminders", release); delErr != nil {
			log.Printf("pengingat periode %d tidak bisa dilepas: %v", p.ID, delErr)
		}
		return false, err
	}
	return true, nil
}

func (s *Service) deliver(ctx context.Context, p endingPeriod) error {
	var users []struct {
		Email string `json:"email"`
		Nama  string `json:"nama"`
	}
	query := url.Values{
		"select":  {"email,nama"},
		"user_id": {fmt.Sprintf("eq.%d", p.UserID)},
		"limit":   {"1"},
	}
	if err := s.db.Select(ctx, "users", query, &users); err != nil {
		return err
	}
	if len(users) == 0 || users[0].Email == "" {
		return errors.New("pengguna tidak ditemukan")
	}
	return s.mail.SendRenewalReminderEmail(
		ctx, users[0].Email, users[0].Nama, p.Plan().Name, idtime.LongDateTime(p.EndsAt), s.appURL+"/dashboard/billing",
	)
}

func (s *Service) Loop(ctx context.Context, every time.Duration) {
	ticker := time.NewTicker(every)
	defer ticker.Stop()
	for {
		if sent, err := s.Run(ctx); err != nil {
			log.Printf("pengingat paket gagal dijalankan: %v", err)
		} else if sent > 0 {
			log.Printf("pengingat paket terkirim: %d", sent)
		}
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}
