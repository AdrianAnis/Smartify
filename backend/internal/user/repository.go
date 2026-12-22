package user

import (
	"context"
	"fmt"
	"net/url"
	"time"

	"smartify/backend/internal/supabase"
)

type Account struct {
	UserID       int64   `json:"user_id"`
	Email        string  `json:"email"`
	Nama         string  `json:"nama"`
	Role         string  `json:"role"`
	AvatarURL    *string `json:"avatar_url"`
	PasswordHash *string `json:"password_hash"`
}

type Verification struct {
	ID        int64     `json:"id"`
	ExpiresAt time.Time `json:"expires_at"`
}

type TempRegistration struct {
	PasswordHash string    `json:"password_hash"`
	Nama         string    `json:"nama"`
	Role         string    `json:"role"`
	ExpiresAt    time.Time `json:"expires_at"`
}

type ResetToken struct {
	ID        int64     `json:"id"`
	UserID    int64     `json:"user_id"`
	ExpiresAt time.Time `json:"expires_at"`
}

type Repository struct {
	db *supabase.Client
}

func NewRepository(db *supabase.Client) *Repository {
	return &Repository{db: db}
}

func nowRFC3339() string { return time.Now().UTC().Format(time.RFC3339Nano) }

func eq(column, value string) url.Values {
	return url.Values{column: {"eq." + value}}
}

func (r *Repository) FindByEmail(ctx context.Context, email string) (*Account, error) {
	var rows []Account
	q := url.Values{
		"select": {"user_id,email,nama,role,avatar_url,password_hash"},
		"email":  {"eq." + email},
		"limit":  {"1"},
	}
	if err := r.db.Select(ctx, "users", q, &rows); err != nil {
		return nil, err
	}
	if len(rows) == 0 {
		return nil, nil
	}
	return &rows[0], nil
}

func (r *Repository) InsertUser(ctx context.Context, email, passwordHash, nama, role string) (*Account, error) {
	var rows []Account
	body := map[string]any{
		"email": email, "password_hash": passwordHash, "nama": nama, "role": role,
	}
	if err := r.db.Insert(ctx, "users", body, &rows); err != nil {
		return nil, err
	}
	if len(rows) == 0 {
		return nil, fmt.Errorf("user tidak tersimpan")
	}
	return &rows[0], nil
}

func (r *Repository) UpdatePasswordHash(ctx context.Context, userID int64, hash string) error {
	return r.db.Update(ctx, "users", eq("user_id", fmt.Sprint(userID)), map[string]any{"password_hash": hash}, nil)
}

func (r *Repository) CreateSession(ctx context.Context, userID int64, token string, expiresAt time.Time) error {
	_ = r.db.Delete(ctx, "user_sessions", url.Values{
		"user_id":    {fmt.Sprintf("eq.%d", userID)},
		"expires_at": {"lt." + nowRFC3339()},
	})
	return r.db.Insert(ctx, "user_sessions", map[string]any{
		"user_id": userID, "token": token, "expires_at": expiresAt.UTC().Format(time.RFC3339Nano),
	}, nil)
}

func (r *Repository) DeleteSession(ctx context.Context, token string) error {
	return r.db.Delete(ctx, "user_sessions", eq("token", token))
}

func (r *Repository) DeleteSessionsForUser(ctx context.Context, userID int64) error {
	return r.db.Delete(ctx, "user_sessions", eq("user_id", fmt.Sprint(userID)))
}

func (r *Repository) ResetVerification(ctx context.Context, email, code string, expiresAt time.Time) error {
	_ = r.db.Delete(ctx, "email_verifications", eq("email", email))
	return r.db.Insert(ctx, "email_verifications", map[string]any{
		"email": email, "code": code, "expires_at": expiresAt.UTC().Format(time.RFC3339Nano), "is_used": false,
	}, nil)
}

func (r *Repository) FindValidVerification(ctx context.Context, email, code string) (*Verification, error) {
	var rows []Verification
	q := url.Values{
		"select":  {"id,expires_at"},
		"email":   {"eq." + email},
		"code":    {"eq." + code},
		"is_used": {"eq.false"},
		"order":   {"created_at.desc"},
		"limit":   {"1"},
	}
	if err := r.db.Select(ctx, "email_verifications", q, &rows); err != nil {
		return nil, err
	}
	if len(rows) == 0 {
		return nil, nil
	}
	return &rows[0], nil
}

func (r *Repository) MarkVerificationUsed(ctx context.Context, id int64) error {
	return r.db.Update(ctx, "email_verifications", eq("id", fmt.Sprint(id)), map[string]any{"is_used": true}, nil)
}

func (r *Repository) SaveTempRegistration(ctx context.Context, email, passwordHash, nama, role string, expiresAt time.Time) error {
	_ = r.db.Delete(ctx, "temporary_registrations", url.Values{"expires_at": {"lt." + nowRFC3339()}})
	_ = r.db.Delete(ctx, "temporary_registrations", eq("email", email))
	return r.db.Insert(ctx, "temporary_registrations", map[string]any{
		"email": email, "password_hash": passwordHash, "nama": nama, "role": role,
		"expires_at": expiresAt.UTC().Format(time.RFC3339Nano),
	}, nil)
}

func (r *Repository) FindTempRegistration(ctx context.Context, email string) (*TempRegistration, error) {
	var rows []TempRegistration
	q := url.Values{
		"select": {"password_hash,nama,role,expires_at"},
		"email":  {"eq." + email},
		"limit":  {"1"},
	}
	if err := r.db.Select(ctx, "temporary_registrations", q, &rows); err != nil {
		return nil, err
	}
	if len(rows) == 0 {
		return nil, nil
	}
	return &rows[0], nil
}

func (r *Repository) ExtendTempRegistration(ctx context.Context, email string, expiresAt time.Time) error {
	return r.db.Update(ctx, "temporary_registrations", eq("email", email), map[string]any{
		"expires_at": expiresAt.UTC().Format(time.RFC3339Nano),
	}, nil)
}

func (r *Repository) DeleteTempRegistration(ctx context.Context, email string) error {
	return r.db.Delete(ctx, "temporary_registrations", eq("email", email))
}

func (r *Repository) SaveResetToken(ctx context.Context, userID int64, tokenHash string, expiresAt time.Time) error {
	_ = r.db.Delete(ctx, "password_reset_tokens", eq("user_id", fmt.Sprint(userID)))
	return r.db.Insert(ctx, "password_reset_tokens", map[string]any{
		"user_id": userID, "token_hash": tokenHash, "expires_at": expiresAt.UTC().Format(time.RFC3339Nano),
	}, nil)
}

func (r *Repository) FindResetToken(ctx context.Context, tokenHash string) (*ResetToken, error) {
	var rows []ResetToken
	q := url.Values{
		"select":     {"id,user_id,expires_at"},
		"token_hash": {"eq." + tokenHash},
		"limit":      {"1"},
	}
	if err := r.db.Select(ctx, "password_reset_tokens", q, &rows); err != nil {
		return nil, err
	}
	if len(rows) == 0 {
		return nil, nil
	}
	return &rows[0], nil
}

func (r *Repository) DeleteResetToken(ctx context.Context, id int64) error {
	return r.db.Delete(ctx, "password_reset_tokens", eq("id", fmt.Sprint(id)))
}

func (r *Repository) DeleteResetTokensForUser(ctx context.Context, userID int64) error {
	return r.db.Delete(ctx, "password_reset_tokens", eq("user_id", fmt.Sprint(userID)))
}
