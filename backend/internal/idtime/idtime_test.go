package idtime

import (
	"testing"
	"time"
)

func TestFormats(t *testing.T) {
	end := time.Date(2026, 12, 19, 16, 59, 0, 0, time.UTC)
	if got := Date(end); got != "19 Desember 2026" {
		t.Errorf("Date = %q", got)
	}
	if got := LongDate(end); got != "Sabtu, 19 Desember 2026" {
		t.Errorf("LongDate = %q", got)
	}
	if got := LongDateTime(end); got != "Sabtu, 19 Desember 2026 pukul 23.59" {
		t.Errorf("LongDateTime = %q", got)
	}
}
