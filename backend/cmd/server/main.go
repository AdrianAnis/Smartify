package main

import (
	"context"
	"log"
	"time"

	"smartify/backend/internal/auth"
	"smartify/backend/internal/config"
	"smartify/backend/internal/httpapi"
	"smartify/backend/internal/mailer"
	"smartify/backend/internal/payment"
	"smartify/backend/internal/ratelimit"
	"smartify/backend/internal/reminder"
	"smartify/backend/internal/supabase"
	"smartify/backend/internal/user"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatal(err)
	}

	db := supabase.New(cfg.SupabaseURL, cfg.SupabaseKey)
	mayar := payment.NewMayarClient(cfg.MayarBaseURL, cfg.MayarAPIKey)
	mail := mailer.New(cfg.ResendAPIKey, cfg.FromEmail)
	userService := user.NewService(user.NewRepository(db), mail, cfg.JWTSecret)

	go reminder.New(db, mail, cfg.AppURL).Loop(context.Background(), time.Hour)

	app := httpapi.New(httpapi.Deps{
		DB:           db,
		Verifier:     auth.NewVerifier(db, cfg.JWTSecret),
		Payments:     payment.NewService(db, mayar),
		Users:        userService,
		RateLimit:    ratelimit.New(db),
		AppURL:       cfg.AppURL,
		CookieSecure: cfg.CookieSecure,
		WebhookToken: cfg.MayarWebhookToken,
		Company:      payment.CompanyInfo{Name: cfg.CompanyName, Address: cfg.CompanyAddress},
	})

	log.Printf("backend listening on :%s", cfg.Port)
	log.Fatal(app.Listen(":" + cfg.Port))
}
