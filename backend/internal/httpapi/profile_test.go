package httpapi

import "testing"

func intPtr(v int) *int { return &v }

func TestValidateProfileTrimsAndAccepts(t *testing.T) {
	body := profileBody{Nama: "  Ibu Sari  ", Sekolah: " SMPN 1 Bandung ", MataPelajaran: "IPA", LamaMengajarTahun: intPtr(12)}
	if msg := validateProfile(&body); msg != "" {
		t.Fatalf("expected valid profile, got %q", msg)
	}
	if body.Nama != "Ibu Sari" || body.Sekolah != "SMPN 1 Bandung" {
		t.Fatalf("expected trimmed values, got %q and %q", body.Nama, body.Sekolah)
	}
}

func TestValidateProfileRejectsBadInput(t *testing.T) {
	cases := map[string]profileBody{
		"short name":     {Nama: "A"},
		"negative years": {Nama: "Ibu Sari", LamaMengajarTahun: intPtr(-1)},
		"too many years": {Nama: "Ibu Sari", LamaMengajarTahun: intPtr(61)},
		"long school":    {Nama: "Ibu Sari", Sekolah: string(make([]rune, 151))},
	}
	for name, body := range cases {
		if msg := validateProfile(&body); msg == "" {
			t.Errorf("%s: expected an error", name)
		}
	}
}

func TestOptionalTextEmptyBecomesNull(t *testing.T) {
	if optionalText("") != nil {
		t.Fatal("expected nil for empty text")
	}
	if got := optionalText("IPA"); got == nil || *got != "IPA" {
		t.Fatal("expected pointer to value")
	}
}
