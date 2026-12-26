package auth

import (
	"context"
	"errors"
	"net/url"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"

	"smartify/backend/internal/supabase"
)

var ErrUnauthenticated = errors.New("unauthenticated")

type User struct {
	UserID             int64      `json:"user_id"`
	Email              string     `json:"email"`
	Nama               string     `json:"nama"`
	Role               string     `json:"role"`
	AvatarURL          *string    `json:"avatar_url"`
	SubscriptionStatus string     `json:"subscription_status"`
	ExpiredAt          *time.Time `json:"expired_at"`
	PeriodStartedAt    *time.Time `json:"period_started_at"`
}

type Verifier struct {
	db     *supabase.Client
	secret []byte
}

func NewVerifier(db *supabase.Client, secret string) *Verifier {
	return &Verifier{db: db, secret: []byte(secret)}
}

type claims struct {
	UserID int64  `json:"userId"`
	Role   string `json:"role,omitempty"`
	jwt.RegisteredClaims
}

func IssueToken(secret []byte, userID int64, role string, ttl time.Duration) (string, error) {
	now := time.Now()
	c := claims{
		UserID: userID,
		Role:   role,
		RegisteredClaims: jwt.RegisteredClaims{
			ID:        uuid.NewString(),
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(ttl)),
		},
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, c)
	return token.SignedString(secret)
}

func (v *Verifier) UserFromToken(ctx context.Context, token string) (*User, error) {
	parsed, err := jwt.ParseWithClaims(token, &claims{}, func(t *jwt.Token) (any, error) {
		return v.secret, nil
	}, jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}))
	if err != nil {
		return nil, ErrUnauthenticated
	}
	c, ok := parsed.Claims.(*claims)
	if !ok || c.UserID == 0 {
		return nil, ErrUnauthenticated
	}

	var rows []struct {
		Users *User `json:"users"`
	}
	query := url.Values{
		"select":     {"users(user_id,email,nama,role,avatar_url,subscription_status,expired_at,period_started_at)"},
		"token":      {"eq." + token},
		"expires_at": {"gt." + time.Now().UTC().Format(time.RFC3339Nano)},
		"limit":      {"1"},
	}
	if err := v.db.Select(ctx, "user_sessions", query, &rows); err != nil {
		return nil, err
	}
	if len(rows) == 0 || rows[0].Users == nil || rows[0].Users.UserID != c.UserID {
		return nil, ErrUnauthenticated
	}
	return rows[0].Users, nil
}
