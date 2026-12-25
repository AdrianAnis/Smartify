package ratelimit

import (
	"context"
	"fmt"
	"log"
	"net/url"

	"smartify/backend/internal/supabase"
)

const failClosedRetrySeconds = 60

type Rule struct {
	Key           string
	Limit         int
	WindowSeconds int
}

type Limiter struct {
	db *supabase.Client
}

func New(db *supabase.Client) *Limiter {
	return &Limiter{db: db}
}

type actionConfig struct {
	ipLimit, ipWindow       int
	emailLimit, emailWindow int
}

var actions = map[string]actionConfig{
	"register":       {40, 3600, 3, 3600},
	"resendCode":     {10, 3600, 3, 900},
	"verify":         {100, 900, 5, 900},
	"login":          {100, 900, 5, 900},
	"forgotPassword": {10, 3600, 3, 3600},
	"resetPassword":  {10, 900, 0, 0},
}

func emailKey(action, email string) string {
	return fmt.Sprintf("%s:email:%s", action, email)
}

func RulesFor(action, ip, email string) []Rule {
	cfg, ok := actions[action]
	if !ok {
		return nil
	}
	rules := []Rule{{Key: fmt.Sprintf("%s:ip:%s", action, ip), Limit: cfg.ipLimit, WindowSeconds: cfg.ipWindow}}
	if email != "" && cfg.emailLimit > 0 {
		rules = append(rules, Rule{Key: emailKey(action, email), Limit: cfg.emailLimit, WindowSeconds: cfg.emailWindow})
	}
	return rules
}

func (l *Limiter) Allow(ctx context.Context, rules []Rule) (bool, int) {
	for _, rule := range rules {
		allowed, retryAfter := l.hit(ctx, rule)
		if !allowed {
			return false, retryAfter
		}
	}
	return true, 0
}

func (l *Limiter) ResetEmail(ctx context.Context, action, email string) {
	filter := url.Values{"key": {"eq." + emailKey(action, email)}}
	if err := l.db.Delete(ctx, "rate_limits", filter); err != nil {
		log.Println("rate limit reset error:", err)
	}
}

func (l *Limiter) hit(ctx context.Context, rule Rule) (bool, int) {
	var rows []struct {
		Allowed    bool `json:"allowed"`
		RetryAfter int  `json:"retry_after"`
	}
	body := map[string]any{
		"p_key": rule.Key, "p_limit": rule.Limit, "p_window_seconds": rule.WindowSeconds,
	}
	if err := l.db.RPC(ctx, "rate_limit_hit", body, &rows); err != nil || len(rows) == 0 {
		log.Println("rate limit error:", err)
		return false, failClosedRetrySeconds
	}
	return rows[0].Allowed, rows[0].RetryAfter
}
