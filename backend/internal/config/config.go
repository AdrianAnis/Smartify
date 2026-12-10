package config

import (
	"errors"
	"os"
	"strings"

	"github.com/joho/godotenv"
)

type Config struct {
	Port              string
	AppURL            string
	CookieSecure      bool
	SupabaseURL       string
	SupabaseKey       string
	JWTSecret         string
	MayarAPIKey       string
	MayarBaseURL      string
	MayarWebhookToken string
	ResendAPIKey      string
	FromEmail         string
	CompanyName       string
	CompanyAddress    string
	CompanyNPWP       string
}

func Load() (Config, error) {
	_ = godotenv.Load("../.env.local", ".env.local")

	cfg := Config{
		Port:              getOr("PORT", "8080"),
		AppURL:            getOr("APP_URL", "http://localhost:3000"),
		SupabaseURL:       strings.TrimRight(os.Getenv("NEXT_PUBLIC_SUPABASE_URL"), "/"),
		SupabaseKey:       os.Getenv("SUPABASE_SERVICE_ROLE_KEY"),
		JWTSecret:         os.Getenv("JWT_SECRET"),
		MayarAPIKey:       os.Getenv("MAYAR_API_KEY"),
		MayarBaseURL:      strings.TrimRight(getOr("MAYAR_API_URL", "https://api.mayar.id"), "/"),
		MayarWebhookToken: os.Getenv("WEBHOOK_MAYAR"),
		ResendAPIKey:      os.Getenv("RESEND_API_KEY"),
		FromEmail:         getOr("FROM_EMAIL", "Smartify <onboarding@resend.dev>"),
		CompanyName:       strings.TrimSpace(os.Getenv("COMPANY_NAME")),
		CompanyAddress:    strings.TrimSpace(os.Getenv("COMPANY_ADDRESS")),
		CompanyNPWP:       strings.TrimSpace(os.Getenv("COMPANY_NPWP")),
	}
	cfg.CookieSecure = strings.HasPrefix(cfg.AppURL, "https://")

	var missing []string
	for name, value := range map[string]string{
		"NEXT_PUBLIC_SUPABASE_URL":  cfg.SupabaseURL,
		"SUPABASE_SERVICE_ROLE_KEY": cfg.SupabaseKey,
		"JWT_SECRET":                cfg.JWTSecret,
		"RESEND_API_KEY":            cfg.ResendAPIKey,
	} {
		if value == "" {
			missing = append(missing, name)
		}
	}
	if len(missing) > 0 {
		return Config{}, errors.New("variabel environment belum diatur: " + strings.Join(missing, ", "))
	}
	return cfg, nil
}

func getOr(name, fallback string) string {
	if value := os.Getenv(name); value != "" {
		return value
	}
	return fallback
}
