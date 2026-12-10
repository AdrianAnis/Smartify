package httpapi

import (
	"fmt"
	"net/url"

	"github.com/gofiber/fiber/v2"
)

type quizSummary struct {
	PublicID    string `json:"public_id"`
	Judul       string `json:"judul"`
	TotalSoal   int    `json:"total_soal"`
	Status      string `json:"status"`
	ModeJawaban string `json:"mode_jawaban"`
	CreatedAt   string `json:"created_at"`
}

const (
	dashboardColumns       = "public_id,judul,total_soal,status,mode_jawaban,created_at"
	dashboardLegacyColumns = "public_id,judul,total_soal,status,created_at"
	defaultAnswerMode      = "digital"
)

func (s *Server) dashboard(c *fiber.Ctx) error {
	user := currentUser(c)
	query := url.Values{
		"select":  {dashboardColumns},
		"guru_id": {fmt.Sprintf("eq.%d", user.UserID)},
		"order":   {"created_at.desc"},
	}
	var rows []quizSummary
	if err := s.deps.DB.Select(c.Context(), "kuis", query, &rows); err != nil {
		query.Set("select", dashboardLegacyColumns)
		rows = nil
		if err := s.deps.DB.Select(c.Context(), "kuis", query, &rows); err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Daftar kuis belum bisa dimuat. Muat ulang halaman sebentar lagi."})
		}
	}
	for i := range rows {
		if rows[i].ModeJawaban == "" {
			rows[i].ModeJawaban = defaultAnswerMode
		}
	}
	if rows == nil {
		rows = []quizSummary{}
	}
	return c.JSON(fiber.Map{"quizzes": rows})
}
