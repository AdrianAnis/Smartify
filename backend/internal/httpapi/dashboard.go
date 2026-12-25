package httpapi

import (
	"fmt"
	"net/url"

	"github.com/gofiber/fiber/v2"
)

type quizSummary struct {
	PublicID  string `json:"public_id"`
	Judul     string `json:"judul"`
	TotalSoal int    `json:"total_soal"`
	Status    string `json:"status"`
	CreatedAt string `json:"created_at"`
}

const dashboardColumns = "public_id,judul,total_soal,status,created_at"

func (s *Server) dashboard(c *fiber.Ctx) error {
	user := currentUser(c)
	query := url.Values{
		"select":  {dashboardColumns},
		"guru_id": {fmt.Sprintf("eq.%d", user.UserID)},
		"order":   {"created_at.desc"},
	}
	var rows []quizSummary
	if err := s.deps.DB.Select(c.Context(), "kuis", query, &rows); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Daftar kuis belum bisa dimuat. Muat ulang halaman sebentar lagi."})
	}
	if rows == nil {
		rows = []quizSummary{}
	}
	return c.JSON(fiber.Map{"quizzes": rows})
}
