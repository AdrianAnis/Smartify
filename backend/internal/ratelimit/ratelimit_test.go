package ratelimit

import "testing"

func TestRulesForMatchesSpecification(t *testing.T) {
	login := RulesFor("login", "1.2.3.4", "guru@example.com")
	if len(login) != 2 || login[0].Limit != 20 || login[0].WindowSeconds != 900 || login[1].Limit != 5 || login[1].WindowSeconds != 900 {
		t.Fatalf("aturan login tidak sesuai: %+v", login)
	}

	register := RulesFor("register", "1.2.3.4", "guru@example.com")
	if len(register) != 2 || register[0].Limit != 3 || register[0].WindowSeconds != 3600 || register[1].Limit != 3 || register[1].WindowSeconds != 3600 {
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
