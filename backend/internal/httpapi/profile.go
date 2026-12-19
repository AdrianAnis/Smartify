package httpapi

import (
	"fmt"
	"net/url"
	"strings"
	"unicode/utf8"

	"github.com/gofiber/fiber/v2"
)

const (
	profileColumns     = "nama,email,sekolah,mata_pelajaran,lama_mengajar_tahun"
	maxNamaLength      = 100
	maxSekolahLength   = 150
	maxMapelLength     = 100
	maxTeachingYears   = 60
	profileUnavailable = "Profil belum bisa dimuat. Coba lagi sebentar lagi."
)

type teacherProfile struct {
	Nama              string  `json:"nama"`
	Email             string  `json:"email"`
	Sekolah           *string `json:"sekolah"`
	MataPelajaran     *string `json:"mata_pelajaran"`
	LamaMengajarTahun *int    `json:"lama_mengajar_tahun"`
}

type profileBody struct {
	Nama              string `json:"nama"`
	Sekolah           string `json:"sekolah"`
	MataPelajaran     string `json:"mata_pelajaran"`
	LamaMengajarTahun *int   `json:"lama_mengajar_tahun"`
}

func optionalText(value string) *string {
	if value == "" {
		return nil
	}
	return &value
}

func validateProfile(body *profileBody) string {
	body.Nama = strings.TrimSpace(body.Nama)
	body.Sekolah = strings.TrimSpace(body.Sekolah)
	body.MataPelajaran = strings.TrimSpace(body.MataPelajaran)

	if utf8.RuneCountInString(body.Nama) < 2 || utf8.RuneCountInString(body.Nama) > maxNamaLength {
		return fmt.Sprintf("Nama harus 2 sampai %d huruf", maxNamaLength)
	}
	if utf8.RuneCountInString(body.Sekolah) > maxSekolahLength {
		return fmt.Sprintf("Nama sekolah maksimal %d huruf", maxSekolahLength)
	}
	if utf8.RuneCountInString(body.MataPelajaran) > maxMapelLength {
		return fmt.Sprintf("Mata pelajaran maksimal %d huruf", maxMapelLength)
	}
	if body.LamaMengajarTahun != nil && (*body.LamaMengajarTahun < 0 || *body.LamaMengajarTahun > maxTeachingYears) {
		return fmt.Sprintf("Lama mengajar harus 0 sampai %d tahun", maxTeachingYears)
	}
	return ""
}

func userFilter(userID int64) url.Values {
	return url.Values{"user_id": {fmt.Sprintf("eq.%d", userID)}}
}

func (s *Server) profile(c *fiber.Ctx) error {
	query := userFilter(currentUser(c).UserID)
	query.Set("select", profileColumns)
	query.Set("limit", "1")
	var rows []teacherProfile
	if err := s.deps.DB.Select(c.Context(), "users", query, &rows); err != nil || len(rows) == 0 {
		return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{"error": profileUnavailable})
	}
	return c.JSON(fiber.Map{"profile": rows[0]})
}

func (s *Server) updateProfile(c *fiber.Ctx) error {
	var body profileBody
	if err := decodeStrict(c.Body(), &body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Data profil tidak valid"})
	}
	if msg := validateProfile(&body); msg != "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": msg})
	}

	filter := userFilter(currentUser(c).UserID)
	filter.Set("select", profileColumns)
	update := map[string]any{
		"nama":                body.Nama,
		"sekolah":             optionalText(body.Sekolah),
		"mata_pelajaran":      optionalText(body.MataPelajaran),
		"lama_mengajar_tahun": body.LamaMengajarTahun,
	}
	var rows []teacherProfile
	if err := s.deps.DB.Update(c.Context(), "users", filter, update, &rows); err != nil || len(rows) == 0 {
		return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{"error": "Profil belum tersimpan. Coba lagi sebentar lagi."})
	}
	return c.JSON(fiber.Map{"profile": rows[0]})
}
