package ratelimit

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"smartify/backend/internal/supabase"
)

func TestRulesForMatchesSpecification(t *testing.T) {
	login := RulesFor("login", "1.2.3.4", "guru@example.com")
	if len(login) != 2 || login[0].Limit != 100 || login[0].WindowSeconds != 900 || login[1].Limit != 5 || login[1].WindowSeconds != 900 {
		t.Fatalf("aturan login tidak sesuai: %+v", login)
	}

	register := RulesFor("register", "1.2.3.4", "guru@example.com")
	if len(register) != 2 || register[0].Limit != 40 || register[0].WindowSeconds != 3600 || register[1].Limit != 3 || register[1].WindowSeconds != 3600 {
		t.Fatalf("aturan registrasi tidak sesuai: %+v", register)
	}
}

func TestRulesForSkipsEmailWhenEmpty(t *testing.T) {
	if rules := RulesFor("login", "1.2.3.4", ""); len(rules) != 1 {
		t.Fatalf("tanpa email hanya aturan IP yang berlaku: %+v", rules)
	}
	if rules := RulesFor("tidakada", "1.2.3.4", "a@b.co"); rules != nil {
		t.Fatalf("aksi tidak dikenal harus tanpa aturan: %+v", rules)
	}
}

func TestResetEmailClearsOnlyThatAccount(t *testing.T) {
	var requests []string
	server := httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		requests = append(requests, r.Method+" "+r.URL.Path+" "+r.URL.Query().Get("key"))
		rw.WriteHeader(http.StatusNoContent)
	}))
	defer server.Close()

	New(supabase.New(server.URL, "kunci-tes")).ResetEmail(context.Background(), "login", "guru@example.com")

	if len(requests) != 1 || requests[0] != "DELETE /rest/v1/rate_limits eq.login:email:guru@example.com" {
		t.Fatalf("hanya jatah akun itu yang boleh dihapus: %v", requests)
	}
}
