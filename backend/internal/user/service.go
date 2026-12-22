package user

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"log"
	"math/big"
	"net/url"
	"time"

	"golang.org/x/crypto/bcrypt"

	"smartify/backend/internal/auth"
)

const (
	verificationTTL     = 15 * time.Minute
	sessionDays         = 1
	sessionDaysRemember = 30
	resetTokenTTL       = time.Hour
)

const (
	RoleGuru  = "guru"
	RoleSiswa = "siswa"
)

func IsSelfServiceRole(role string) bool {
	return role == RoleGuru || role == RoleSiswa
}

func HomePathFor(role string) string {
	if role == RoleSiswa {
		return "/siswa"
	}
	return "/dashboard"
}

var (
	ErrEmailTaken          = errors.New("Email sudah terdaftar")
	ErrInvalidCredential   = errors.New("Email atau password salah")
	ErrGoogleAccount       = errors.New("Akun ini terdaftar dengan Google. Silakan masuk dengan tombol Google.")
	ErrInvalidCode         = errors.New("Kode verifikasi tidak valid")
	ErrCodeExpired         = errors.New("Kode verifikasi sudah kadaluarsa")
	ErrRegistrationGone    = errors.New("Data registrasi tidak ditemukan. Silakan registrasi ulang.")
	ErrRegistrationExpired = errors.New("Data registrasi sudah kadaluarsa. Silakan registrasi ulang.")
	ErrResetTokenInvalid   = errors.New("Tautan tidak valid atau sudah kadaluarsa")
)

type Mailer interface {
	SendVerificationEmail(ctx context.Context, email, code, nama string) error
	SendPasswordResetEmail(ctx context.Context, email, nama, resetURL string) error
}

type Session struct {
	Token  string
	MaxAge int
}

type Service struct {
	repo   *Repository
	mailer Mailer
	secret []byte
	now    func() time.Time
}

func NewService(repo *Repository, mailer Mailer, jwtSecret string) *Service {
	return &Service{repo: repo, mailer: mailer, secret: []byte(jwtSecret), now: time.Now}
}

func randomCode() (string, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(900000))
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%06d", n.Int64()+100000), nil
}

func randomHexToken(nBytes int) (string, error) {
	buf := make([]byte, nBytes)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return hex.EncodeToString(buf), nil
}

func hashResetToken(plain string) string {
	sum := sha256.Sum256([]byte(plain))
	return hex.EncodeToString(sum[:])
}

func (s *Service) createVerification(ctx context.Context, email string) (string, error) {
	code, err := randomCode()
	if err != nil {
		return "", err
	}
	if err := s.repo.ResetVerification(ctx, email, code, s.now().Add(verificationTTL)); err != nil {
		return "", errors.New("gagal menyimpan data verifikasi")
	}
	return code, nil
}

func (s *Service) InitiateRegistration(ctx context.Context, email, password, nama, role string) error {
	if !IsSelfServiceRole(role) {
		return errors.New("Peran akun tidak valid")
	}

	existing, err := s.repo.FindByEmail(ctx, email)
	if err != nil {
		return err
	}
	if existing != nil {
		return ErrEmailTaken
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}

	if err := s.repo.SaveTempRegistration(ctx, email, string(hash), nama, role, s.now().Add(verificationTTL)); err != nil {
		return errors.New("gagal menyimpan data sementara")
	}

	code, err := s.createVerification(ctx, email)
	if err != nil {
		return err
	}

	if err := s.mailer.SendVerificationEmail(ctx, email, code, nama); err != nil {
		return errors.New("gagal mengirim email verifikasi")
	}
	return nil
}

func (s *Service) ResendVerificationCode(ctx context.Context, email string) error {
	temp, err := s.repo.FindTempRegistration(ctx, email)
	if err != nil {
		return err
	}
	if temp == nil {
		return ErrRegistrationGone
	}

	code, err := s.createVerification(ctx, email)
	if err != nil {
		return err
	}
	_ = s.repo.ExtendTempRegistration(ctx, email, s.now().Add(verificationTTL))

	if err := s.mailer.SendVerificationEmail(ctx, email, code, temp.Nama); err != nil {
		return errors.New("gagal mengirim email verifikasi")
	}
	return nil
}

func (s *Service) VerifyAndCreateUser(ctx context.Context, email, code string) (*Account, error) {
	verification, err := s.repo.FindValidVerification(ctx, email, code)
	if err != nil {
		return nil, err
	}
	if verification == nil {
		return nil, ErrInvalidCode
	}
	if s.now().After(verification.ExpiresAt) {
		return nil, ErrCodeExpired
	}

	temp, err := s.repo.FindTempRegistration(ctx, email)
	if err != nil {
		return nil, err
	}
	if temp == nil {
		return nil, ErrRegistrationGone
	}
	if s.now().After(temp.ExpiresAt) {
		return nil, ErrRegistrationExpired
	}

	created, err := s.repo.InsertUser(ctx, email, temp.PasswordHash, temp.Nama, temp.Role)
	if err != nil {
		return nil, errors.New("gagal membuat akun")
	}

	_ = s.repo.MarkVerificationUsed(ctx, verification.ID)
	_ = s.repo.DeleteTempRegistration(ctx, email)

	return created, nil
}

func (s *Service) Login(ctx context.Context, email, password string, rememberMe bool) (*Account, *Session, error) {
	account, err := s.repo.FindByEmail(ctx, email)
	if err != nil {
		return nil, nil, err
	}
	if account == nil {
		return nil, nil, ErrInvalidCredential
	}
	if account.PasswordHash == nil {
		return nil, nil, ErrGoogleAccount
	}
	if bcrypt.CompareHashAndPassword([]byte(*account.PasswordHash), []byte(password)) != nil {
		return nil, nil, ErrInvalidCredential
	}

	session, err := s.CreateSession(ctx, account.UserID, account.Role, rememberMe)
	if err != nil {
		return nil, nil, err
	}
	return account, session, nil
}

func (s *Service) CreateSession(ctx context.Context, userID int64, role string, rememberMe bool) (*Session, error) {
	days := sessionDays
	if rememberMe {
		days = sessionDaysRemember
	}
	ttl := time.Duration(days) * 24 * time.Hour

	token, err := auth.IssueToken(s.secret, userID, role, ttl)
	if err != nil {
		return nil, err
	}
	if err := s.repo.CreateSession(ctx, userID, token, s.now().Add(ttl)); err != nil {
		return nil, errors.New("gagal membuat sesi login")
	}
	return &Session{Token: token, MaxAge: days * 24 * 60 * 60}, nil
}

func (s *Service) Logout(ctx context.Context, token string) error {
	if token == "" {
		return nil
	}
	return s.repo.DeleteSession(ctx, token)
}

func (s *Service) ForgotPassword(ctx context.Context, email, appURL string) {
	account, err := s.repo.FindByEmail(ctx, email)
	if err != nil || account == nil {
		return
	}

	plainToken, err := randomHexToken(32)
	if err != nil {
		return
	}
	if err := s.repo.SaveResetToken(ctx, account.UserID, hashResetToken(plainToken), s.now().Add(resetTokenTTL)); err != nil {
		return
	}

	resetURL := fmt.Sprintf("%s/auth/reset-password?token=%s", appURL, url.QueryEscape(plainToken))
	if err := s.mailer.SendPasswordResetEmail(ctx, email, account.Nama, resetURL); err != nil {
		log.Println("forgot-password send email:", err)
	}
}

func (s *Service) ResetPassword(ctx context.Context, plainToken, password string) error {
	if len(plainToken) < 32 {
		return ErrResetTokenInvalid
	}
	row, err := s.repo.FindResetToken(ctx, hashResetToken(plainToken))
	if err != nil {
		return err
	}
	if row == nil {
		return ErrResetTokenInvalid
	}
	if s.now().After(row.ExpiresAt) {
		_ = s.repo.DeleteResetToken(ctx, row.ID)
		return ErrResetTokenInvalid
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	if err := s.repo.UpdatePasswordHash(ctx, row.UserID, string(hash)); err != nil {
		return errors.New("gagal memperbarui password")
	}

	_ = s.repo.DeleteResetTokensForUser(ctx, row.UserID)
	_ = s.repo.DeleteSessionsForUser(ctx, row.UserID)
	return nil
}
