package main

import (
	"log"

	"smartify/backend/internal/auth"
	"smartify/backend/internal/config"
	"smartify/backend/internal/httpapi"
	"smartify/backend/internal/mailer"
	"smartify/backend/internal/ratelimit"
	"smartify/backend/internal/supabase"
	"smartify/backend/internal/user"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatal(err)
	}

	db := supabase.New(cfg.SupabaseURL, cfg.SupabaseKey)
	mail := mailer.New(cfg.ResendAPIKey, cfg.FromEmail)
	userService := user.NewService(user.NewRepository(db), mail, cfg.JWTSecret)

	app := httpapi.New(httpapi.Deps{
		DB:           db,
		Verifier:     auth.NewVerifier(db, cfg.JWTSecret),
		Users:        userService,
		RateLimit:    ratelimit.New(db),
		AppURL:       cfg.AppURL,
		CookieSecure: cfg.CookieSecure,
	})

	log.Printf("backend listening on :%s", cfg.Port)
	log.Fatal(app.Listen(":" + cfg.Port))
}
