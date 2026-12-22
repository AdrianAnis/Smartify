package user

import "testing"

func TestIsSelfServiceRole(t *testing.T) {
	cases := map[string]bool{
		"guru":  true,
		"siswa": true,
		"admin": false,
		"":      false,
		"Guru":  false,
	}
	for role, want := range cases {
		if got := IsSelfServiceRole(role); got != want {
			t.Errorf("IsSelfServiceRole(%q) = %v, want %v", role, got, want)
		}
	}
}

func TestHomePathFor(t *testing.T) {
	cases := map[string]string{
		"siswa": "/siswa",
		"guru":  "/dashboard",
		"admin": "/dashboard",
	}
	for role, want := range cases {
		if got := HomePathFor(role); got != want {
			t.Errorf("HomePathFor(%q) = %q, want %q", role, got, want)
		}
	}
}
