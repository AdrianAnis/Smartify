package httpapi

import (
	"fmt"
	"regexp"
	"strings"

	"github.com/gofiber/fiber/v2"

	"smartify/backend/internal/ratelimit"
	"smartify/backend/internal/user"
)

var emailPattern = regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]+$`)
var sixDigitPattern = regexp.MustCompile(`^\d{6}$`)

func clientIP(c *fiber.Ctx) string {
	if v := strings.TrimSpace(c.Get("cf-connecting-ip")); v != "" {
		return v
	}
	return c.IP()
}

func (s *Server) rateLimited(c *fiber.Ctx, action, email string) bool {
	rules := ratelimit.RulesFor(action, clientIP(c), email)
	allowed, retryAfter := s.deps.RateLimit.Allow(c.Context(), rules)
	if allowed {
		return false
	}
	minutes := retryAfter / 60
	if minutes < 1 {
		minutes = 1
	}
	c.Set("Retry-After", fmt.Sprint(retryAfter))
	_ = c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
		"error": fmt.Sprintf("Terlalu banyak percobaan. Silakan coba lagi dalam %d menit.", minutes),
	})
	return true
}

func (s *Server) setAuthCookie(c *fiber.Ctx, token string, maxAge int) {
	c.Cookie(&fiber.Cookie{
		Name: authCookie, Value: token, Path: "/", MaxAge: maxAge,
		HTTPOnly: true, Secure: s.deps.CookieSecure, SameSite: "Lax",
	})
}

func (s *Server) clearAuthCookie(c *fiber.Ctx) {
	c.Cookie(&fiber.Cookie{
		Name: authCookie, Value: "", Path: "/", MaxAge: -1,
		HTTPOnly: true, Secure: s.deps.CookieSecure, SameSite: "Lax",
	})
}

type registerBody struct {
	Nama     string `json:"nama"`
	Email    string `json:"email"`
	Password string `json:"password"`
	Peran    string `json:"peran"`
}

func (s *Server) register(c *fiber.Ctx) error {
	var body registerBody
	if err := decodeStrict(c.Body(), &body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Permintaan tidak valid"})
	}
	nama := strings.TrimSpace(body.Nama)
	email := strings.ToLower(strings.TrimSpace(body.Email))
	password := body.Password
	role := strings.TrimSpace(body.Peran)
	if role == "" {
		role = user.RoleGuru
	}

	if email == "" || password == "" || nama == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Semua field harus diisi"})
	}
	if len(password) < 8 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Password minimal 8 karakter"})
	}
	if !emailPattern.MatchString(email) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Format email tidak valid"})
	}
	if !user.IsSelfServiceRole(role) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Pilih daftar sebagai guru atau siswa"})
	}
	if s.rateLimited(c, "register", email) {
		return nil
	}

	if err := s.deps.Users.InitiateRegistration(c.Context(), email, password, nama, role); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}

	return c.JSON(fiber.Map{
		"success": true,
		"message": "Kode verifikasi telah dikirim ke email Anda. Silakan cek inbox atau folder spam.",
		"email":   email, "expiresIn": 15,
	})
}

type resendCodeBody struct {
	Email string `json:"email"`
}

func (s *Server) resendCode(c *fiber.Ctx) error {
	var body resendCodeBody
	if err := decodeStrict(c.Body(), &body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Permintaan tidak valid"})
	}
	email := strings.ToLower(strings.TrimSpace(body.Email))
	if email == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Email harus diisi"})
	}
	if s.rateLimited(c, "resendCode", email) {
		return nil
	}
	if err := s.deps.Users.ResendVerificationCode(c.Context(), email); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"success": true, "message": "Kode verifikasi baru telah dikirim ke email Anda", "expiresIn": 15})
}

type verifyBody struct {
	Email string `json:"email"`
	Code  string `json:"code"`
}

func (s *Server) verify(c *fiber.Ctx) error {
	var body verifyBody
	if err := decodeStrict(c.Body(), &body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Permintaan tidak valid"})
	}
	email := strings.ToLower(strings.TrimSpace(body.Email))
	code := strings.TrimSpace(body.Code)
	if email == "" || code == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Email dan kode verifikasi harus diisi"})
	}
	if !sixDigitPattern.MatchString(code) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Kode verifikasi harus 6 digit angka"})
	}
	if s.rateLimited(c, "verify", email) {
		return nil
	}
	account, err := s.deps.Users.VerifyAndCreateUser(c.Context(), email, code)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{
		"success": true,
		"message": "Email berhasil diverifikasi! Akun Anda telah aktif. Silakan login.",
		"user":    fiber.Map{"email": account.Email, "nama": account.Nama},
	})
}

type loginBody struct {
	Email      string `json:"email"`
	Password   string `json:"password"`
	RememberMe bool   `json:"rememberMe"`
}

func (s *Server) login(c *fiber.Ctx) error {
	var body loginBody
	if err := decodeStrict(c.Body(), &body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Permintaan tidak valid"})
	}
	email := strings.ToLower(strings.TrimSpace(body.Email))
	password := body.Password
	if email == "" || password == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Email dan password harus diisi"})
	}
	if s.rateLimited(c, "login", email) {
		return nil
	}

	account, session, err := s.deps.Users.Login(c.Context(), email, password, body.RememberMe)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}

	s.deps.RateLimit.ResetEmail(c.Context(), "login", email)
	s.setAuthCookie(c, session.Token, session.MaxAge)
	return c.JSON(fiber.Map{
		"success": true, "redirectTo": user.HomePathFor(account.Role),
		"user": fiber.Map{
			"user_id": account.UserID, "email": account.Email, "nama": account.Nama,
			"role": account.Role, "avatar_url": account.AvatarURL,
		},
	})
}

func (s *Server) logout(c *fiber.Ctx) error {
	token := c.Cookies(authCookie)
	if token != "" {
		_ = s.deps.Users.Logout(c.Context(), token)
	}
	s.clearAuthCookie(c)
	return c.JSON(fiber.Map{"success": true, "message": "Logout berhasil"})
}

func (s *Server) me(c *fiber.Ctx) error {
	return c.JSON(fiber.Map{"user": currentUser(c)})
}

type forgotPasswordBody struct {
	Email string `json:"email"`
}

func (s *Server) forgotPassword(c *fiber.Ctx) error {
	var body forgotPasswordBody
	if err := decodeStrict(c.Body(), &body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Permintaan tidak valid"})
	}
	email := strings.ToLower(strings.TrimSpace(body.Email))
	if email == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Email harus diisi"})
	}
	if !emailPattern.MatchString(email) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Format email tidak valid"})
	}
	if s.rateLimited(c, "forgotPassword", email) {
		return nil
	}
	s.deps.Users.ForgotPassword(c.Context(), email, s.deps.AppURL)
	return c.JSON(fiber.Map{
		"success": true,
		"message": "Jika email terdaftar di Smartify, kami telah mengirimkan tautan untuk mengatur ulang password. Periksa kotak masuk atau folder spam, lalu ikuti petunjuk di email tersebut.",
	})
}

type resetPasswordBody struct {
	Token           string `json:"token"`
	Password        string `json:"password"`
	ConfirmPassword string `json:"confirmPassword"`
}

func (s *Server) resetPassword(c *fiber.Ctx) error {
	var body resetPasswordBody
	if err := decodeStrict(c.Body(), &body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Permintaan tidak valid"})
	}
	if body.Token == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Tautan reset tidak valid"})
	}
	if body.Password == "" || body.ConfirmPassword == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Password dan konfirmasi harus diisi"})
	}
	if body.Password != body.ConfirmPassword {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Password tidak cocok"})
	}
	if len(body.Password) < 8 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Password minimal 8 karakter"})
	}
	if s.rateLimited(c, "resetPassword", "") {
		return nil
	}
	if err := s.deps.Users.ResetPassword(c.Context(), body.Token, body.Password); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"success": true, "message": "Password berhasil diubah. Silakan masuk dengan password baru Anda."})
}
