package reminder

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
	"time"

	"smartify/backend/internal/supabase"
)

var now = time.Date(2026, 12, 11, 3, 0, 0, 0, time.UTC)

type world struct {
	mu       sync.Mutex
	ending   []map[string]any
	later    []map[string]any
	claims   map[int64]bool
	released []string
}

func period(id int64, code string, endsIn time.Duration) map[string]any {
	return map[string]any{
		"id": id, "user_id": 7, "plan_code": code,
		"starts_at": now.Add(-24 * time.Hour).Format(time.RFC3339Nano), "ends_at": now.Add(endsIn).Format(time.RFC3339Nano),
	}
}

func (w *world) server() *httptest.Server {
	return httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		w.mu.Lock()
		defer w.mu.Unlock()
		rw.Header().Set("Content-Type", "application/json")
		switch {
		case r.URL.Path == "/rest/v1/subscription_periods" && r.URL.Query().Get("user_id") != "":
			_ = json.NewEncoder(rw).Encode(w.later)
		case r.URL.Path == "/rest/v1/subscription_periods":
			_ = json.NewEncoder(rw).Encode(w.ending)
		case r.URL.Path == "/rest/v1/subscription_reminders" && r.Method == http.MethodPost:
			var body struct {
				PeriodID int64 `json:"period_id"`
			}
			_ = json.NewDecoder(r.Body).Decode(&body)
			if w.claims[body.PeriodID] {
				rw.WriteHeader(http.StatusConflict)
				_, _ = io.WriteString(rw, `{"code":"23505"}`)
				return
			}
			w.claims[body.PeriodID] = true
			_, _ = io.WriteString(rw, `[]`)
		case r.URL.Path == "/rest/v1/subscription_reminders" && r.Method == http.MethodDelete:
			w.released = append(w.released, r.URL.Query().Get("period_id"))
			w.claims = map[int64]bool{}
			_, _ = io.WriteString(rw, `[]`)
		case r.URL.Path == "/rest/v1/users":
			_, _ = io.WriteString(rw, `[{"email":"guru@example.com","nama":"Bu Guru"}]`)
		default:
			_, _ = io.WriteString(rw, `[]`)
		}
	}))
}

type fakeMail struct {
	sent []string
	err  error
}

func (m *fakeMail) SendRenewalReminderEmail(_ context.Context, email, _, planName, endsAt, renewURL string) error {
	if m.err != nil {
		return m.err
	}
	m.sent = append(m.sent, email+"|"+planName+"|"+endsAt+"|"+renewURL)
	return nil
}

func newService(t *testing.T, w *world, mail *fakeMail) *Service {
	t.Helper()
	w.claims = map[int64]bool{}
	srv := w.server()
	t.Cleanup(srv.Close)
	s := New(supabase.New(srv.URL, "k"), mail, "https://smartify.test/")
	s.now = func() time.Time { return now }
	return s
}

func TestWeeklyPlanIsRemindedWithinLastDayOnlyOnce(t *testing.T) {
	w := &world{ending: []map[string]any{period(1, "pro_weekly", 20*time.Hour)}}
	mail := &fakeMail{}
	s := newService(t, w, mail)

	sent, err := s.Run(context.Background())
	if err != nil || sent != 1 || len(mail.sent) != 1 {
		t.Fatalf("sent = %d err = %v mail = %v", sent, err, mail.sent)
	}
	want := "guru@example.com|Pro Mingguan|Sabtu, 12 Desember 2026 pukul 06.00|https://smartify.test/dashboard/billing"
	if mail.sent[0] != want {
		t.Fatalf("email = %q, want %q", mail.sent[0], want)
	}

	sent, _ = s.Run(context.Background())
	if sent != 0 || len(mail.sent) != 1 {
		t.Fatalf("pengingat terkirim ulang: %v", mail.sent)
	}
}

func TestWeeklyPlanNotRemindedBeforeLastDay(t *testing.T) {
	w := &world{ending: []map[string]any{period(1, "starter_weekly", 30*time.Hour)}}
	mail := &fakeMail{}
	if sent, _ := newService(t, w, mail).Run(context.Background()); sent != 0 {
		t.Fatalf("terkirim terlalu awal: %v", mail.sent)
	}
}

func TestMonthlyPlanIsRemindedThreeDaysBefore(t *testing.T) {
	w := &world{ending: []map[string]any{period(2, "pro_monthly", 60*time.Hour), period(3, "starter_monthly", 80*time.Hour)}}
	mail := &fakeMail{}
	sent, err := newService(t, w, mail).Run(context.Background())
	if err != nil || sent != 1 {
		t.Fatalf("sent = %d err = %v", sent, err)
	}
}

func TestNoReminderWhenNextPeriodAlreadyBought(t *testing.T) {
	w := &world{
		ending: []map[string]any{period(1, "pro_weekly", 10*time.Hour)},
		later: []map[string]any{{
			"id": 9, "plan_code": "pro_weekly",
			"starts_at": now.Add(10 * time.Hour).Format(time.RFC3339Nano), "ends_at": now.Add(10*time.Hour + 7*24*time.Hour).Format(time.RFC3339Nano),
		}},
	}
	mail := &fakeMail{}
	if sent, _ := newService(t, w, mail).Run(context.Background()); sent != 0 || len(mail.sent) != 0 {
		t.Fatalf("tidak perlu mengingatkan yang sudah memperpanjang: %v", mail.sent)
	}
}

func TestEnterpriseIsNeverReminded(t *testing.T) {
	w := &world{ending: []map[string]any{period(1, "enterprise", 10*time.Hour)}}
	mail := &fakeMail{}
	if sent, _ := newService(t, w, mail).Run(context.Background()); sent != 0 {
		t.Fatalf("enterprise tidak boleh diingatkan")
	}
}

func TestFailedSendReleasesClaimSoItRetries(t *testing.T) {
	w := &world{ending: []map[string]any{period(1, "pro_weekly", 10*time.Hour)}}
	mail := &fakeMail{err: errors.New("resend down")}
	s := newService(t, w, mail)

	if sent, _ := s.Run(context.Background()); sent != 0 {
		t.Fatalf("seharusnya gagal")
	}
	if len(w.released) != 1 {
		t.Fatalf("klaim tidak dilepas: %v", w.released)
	}

	mail.err = nil
	if sent, _ := s.Run(context.Background()); sent != 1 {
		t.Fatalf("percobaan ulang seharusnya berhasil")
	}
}
