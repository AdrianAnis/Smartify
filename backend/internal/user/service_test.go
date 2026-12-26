package user

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"golang.org/x/crypto/bcrypt"

	"smartify/backend/internal/supabase"
)

func loginAs(t *testing.T, tipeAkun, password string) (*Session, int, error) {
	t.Helper()
	hash, err := bcrypt.GenerateFromPassword([]byte("benar123"), bcrypt.MinCost)
	if err != nil {
		t.Fatal(err)
	}
	sessions := 0
	server := httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		rw.Header().Set("Content-Type", "application/json")
		if r.URL.Path == "/rest/v1/users" {
			_ = json.NewEncoder(rw).Encode([]map[string]any{{
				"user_id": 7, "email": "akun@example.com", "nama": "Akun", "role": "guru",
				"tipe_akun": tipeAkun, "password_hash": string(hash),
			}})
			return
		}
		if r.URL.Path == "/rest/v1/user_sessions" && r.Method == http.MethodPost {
			sessions++
		}
		_, _ = rw.Write([]byte("[]"))
	}))
	defer server.Close()

	service := NewService(NewRepository(supabase.New(server.URL, "test")), nil, "test-secret")
	_, session, err := service.Login(context.Background(), "akun@example.com", password, false)
	return session, sessions, err
}

func TestLoginRejectsAdminWithoutSession(t *testing.T) {
	session, sessions, err := loginAs(t, "admin_smartify", "benar123")
	if !errors.Is(err, ErrAdminAccount) || session != nil || sessions != 0 {
		t.Fatalf("err=%v session=%v sessions=%d", err, session, sessions)
	}
}

func TestLoginHidesAdminOnWrongPassword(t *testing.T) {
	_, sessions, err := loginAs(t, "admin_smartify", "salah")
	if !errors.Is(err, ErrInvalidCredential) || sessions != 0 {
		t.Fatalf("err=%v sessions=%d", err, sessions)
	}
}

func TestLoginAcceptsTeacher(t *testing.T) {
	session, sessions, err := loginAs(t, "smartify_user", "benar123")
	if err != nil || session == nil || sessions != 1 {
		t.Fatalf("err=%v session=%v sessions=%d", err, session, sessions)
	}
}
