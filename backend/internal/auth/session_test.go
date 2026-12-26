package auth

import (
	"testing"
	"time"
)

func TestIssueTokenIsUniquePerLogin(t *testing.T) {
	first, err := IssueToken([]byte("kunci-tes"), 7, "guru", time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	second, err := IssueToken([]byte("kunci-tes"), 7, "guru", time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	if first == second {
		t.Fatal("dua login ke akun yang sama tidak boleh mendapat token yang sama")
	}
}
