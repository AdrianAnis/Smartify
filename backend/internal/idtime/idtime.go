package idtime

import (
	"fmt"
	"time"
)

var wib = time.FixedZone("WIB", 7*3600)

var months = [...]string{
	"Januari", "Februari", "Maret", "April", "Mei", "Juni",
	"Juli", "Agustus", "September", "Oktober", "November", "Desember",
}

var weekdays = [...]string{"Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"}

func Date(t time.Time) string {
	local := t.In(wib)
	return fmt.Sprintf("%d %s %d", local.Day(), months[local.Month()-1], local.Year())
}

func LongDate(t time.Time) string {
	local := t.In(wib)
	return fmt.Sprintf("%s, %s", weekdays[local.Weekday()], Date(t))
}

func LongDateTime(t time.Time) string {
	local := t.In(wib)
	return fmt.Sprintf("%s pukul %02d.%02d", LongDate(t), local.Hour(), local.Minute())
}
