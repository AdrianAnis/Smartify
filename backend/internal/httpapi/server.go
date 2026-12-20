package httpapi

import (
	"errors"

	"github.com/gofiber/fiber/v2"

	"smartify/backend/internal/auth"
	"smartify/backend/internal/payment"
	"smartify/backend/internal/ratelimit"
	"smartify/backend/internal/supabase"
	"smartify/backend/internal/user"
)

const authCookie = "auth_token"

type Deps struct {
	DB           *supabase.Client
	Verifier     *auth.Verifier
	Payments     *payment.Service
	Users        *user.Service
	RateLimit    *ratelimit.Limiter
	AppURL       string
	CookieSecure bool
	WebhookToken string
	Company      payment.CompanyInfo
}

type Server struct {
	deps Deps
}

func New(deps Deps) *fiber.App {
	s := &Server{deps: deps}
	app := fiber.New(fiber.Config{
		AppName:               "smartify-backend",
		DisableStartupMessage: true,
		ErrorHandler:          errorHandler,
		BodyLimit:             64 * 1024,
	})

	app.Get("/healthz", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"ok": true})
	})

	app.Post("/api/payment/mayar/webhook", s.mayarWebhook)

	app.Post("/api/auth/register", s.register)
	app.Post("/api/auth/resend-code", s.resendCode)
	app.Post("/api/auth/verify", s.verify)
	app.Post("/api/auth/login", s.login)
	app.Post("/api/auth/logout", s.logout)
	app.Post("/api/auth/forgot-password", s.forgotPassword)
	app.Post("/api/auth/reset-password", s.resetPassword)

	authed := app.Group("/api", s.requireUser)
	authed.Get("/auth/me", s.me)
	authed.Get("/dashboard", s.dashboard)
	authed.Post("/payment/checkout", s.checkout)
	authed.Get("/payment/preview", s.previewCheckout)
	authed.Get("/payment/transactions/:id", s.refreshTransaction)
	authed.Get("/payment/transactions/:id/invoice", s.downloadInvoice)
	authed.Get("/user/billing", s.billing)
	authed.Get("/user/quota", s.quota)
	authed.Get("/user/profile", s.profile)
	authed.Patch("/user/profile", s.updateProfile)

	return app
}

func (s *Server) requireUser(c *fiber.Ctx) error {
	token := c.Cookies(authCookie)
	if token == "" {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"error": "Unauthorized"})
	}
	user, err := s.deps.Verifier.UserFromToken(c.Context(), token)
	if err != nil {
		if errors.Is(err, auth.ErrUnauthenticated) {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"error": "Unauthorized"})
		}
		return err
	}
	c.Locals("user", user)
	return c.Next()
}

func currentUser(c *fiber.Ctx) *auth.User {
	user, _ := c.Locals("user").(*auth.User)
	return user
}

func errorHandler(c *fiber.Ctx, err error) error {
	var limitErr payment.LimitError
	if errors.As(err, &limitErr) {
		return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{"error": limitErr.Error()})
	}
	var publicErr payment.PublicError
	if errors.As(err, &publicErr) {
		return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{"error": publicErr.Error()})
	}
	var fiberErr *fiber.Error
	if errors.As(err, &fiberErr) {
		return c.Status(fiberErr.Code).JSON(fiber.Map{"error": fiberErr.Message})
	}
	return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Terjadi kesalahan pada server"})
}
