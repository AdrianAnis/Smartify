package httpapi

import (
	"bytes"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"log"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"

	"smartify/backend/internal/payment"
	"smartify/backend/internal/subscription"
)

type checkoutBody struct {
	PlanCode string `json:"plan_code"`
}

func decodeStrict(raw []byte, out any) error {
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.DisallowUnknownFields()
	return dec.Decode(out)
}

func (s *Server) checkout(c *fiber.Ctx) error {
	user := currentUser(c)
	var body checkoutBody
	if err := decodeStrict(c.Body(), &body); err != nil || !subscription.IsCheckoutPlanCode(body.PlanCode) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Paket tidak valid"})
	}

	view, err := s.deps.Payments.StartCheckout(c.Context(), payment.Buyer{
		UserID: user.UserID, Email: user.Email, Nama: user.Nama,
	}, body.PlanCode)
	if err != nil {
		return err
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"transaction": view})
}

func (s *Server) previewCheckout(c *fiber.Ctx) error {
	code := c.Query("plan_code")
	if !subscription.IsCheckoutPlanCode(code) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Paket tidak valid"})
	}
	preview, err := s.deps.Payments.Preview(c.Context(), currentUser(c).UserID, code)
	if err != nil {
		return err
	}
	return c.JSON(fiber.Map{"preview": preview})
}

func (s *Server) refreshTransaction(c *fiber.Ctx) error {
	user := currentUser(c)
	id := c.Params("id")
	if _, err := uuid.Parse(id); err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Transaksi tidak ditemukan"})
	}

	view, err := s.deps.Payments.RefreshOwn(c.Context(), user.UserID, id)
	if err != nil {
		return err
	}
	if view == nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Transaksi tidak ditemukan"})
	}
	return c.JSON(fiber.Map{"transaction": view})
}

func (s *Server) downloadInvoice(c *fiber.Ctx) error {
	user := currentUser(c)
	id := c.Params("id")
	if _, err := uuid.Parse(id); err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Transaksi tidak ditemukan"})
	}

	pdf, number, err := s.deps.Payments.InvoiceFor(c.Context(), payment.Buyer{
		UserID: user.UserID, Email: user.Email, Nama: user.Nama,
	}, id, s.deps.Company)
	if errors.Is(err, payment.ErrInvoiceNotAvailable) {
		return c.Status(fiber.StatusConflict).JSON(fiber.Map{"error": err.Error()})
	}
	if err != nil {
		return err
	}
	if pdf == nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Transaksi tidak ditemukan"})
	}

	c.Set(fiber.HeaderContentType, "application/pdf")
	c.Set(fiber.HeaderContentDisposition, fmt.Sprintf(`attachment; filename="%s.pdf"`, number))
	c.Set(fiber.HeaderCacheControl, "private, no-store")
	c.Set("X-Content-Type-Options", "nosniff")
	return c.Send(pdf)
}

func (s *Server) mayarWebhook(c *fiber.Ctx) error {
	if s.deps.WebhookToken == "" {
		log.Println("WEBHOOK_MAYAR belum diatur, webhook Mayar ditolak")
		return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{"error": "Webhook belum dikonfigurasi"})
	}

	received := c.Query("token")
	if subtle.ConstantTimeCompare([]byte(received), []byte(s.deps.WebhookToken)) != 1 {
		s.deps.Payments.RecordEvent(c.Context(), payment.Event{
			TokenValid: false, Outcome: "rejected_token", Detail: strPtr("token webhook tidak cocok"),
		})
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{"error": "Unauthorized"})
	}

	var body struct {
		Event *string `json:"event"`
		Data  struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	if err := json.Unmarshal(c.Body(), &body); err != nil || body.Data.ID == "" || len(body.Data.ID) > 100 {
		s.deps.Payments.RecordEvent(c.Context(), payment.Event{
			TokenValid: true, Outcome: "rejected_payload", Detail: strPtr("payload tidak sesuai skema"),
		})
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Payload tidak valid"})
	}

	externalID := body.Data.ID
	minimal := map[string]any{"event": body.Event, "dataId": externalID}

	matched, err := s.deps.Payments.HandleMayarEvent(c.Context(), externalID)
	if err != nil {
		s.deps.Payments.RecordEvent(c.Context(), payment.Event{
			EventName: body.Event, ExternalID: &externalID, TokenValid: true,
			Outcome: "error", Detail: strPtr(err.Error()), Payload: minimal,
		})
		log.Printf("mayar webhook processing error: %v", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Gagal memproses webhook"})
	}

	outcome := "processed"
	if !matched {
		outcome = "unknown_transaction"
	}
	s.deps.Payments.RecordEvent(c.Context(), payment.Event{
		EventName: body.Event, ExternalID: &externalID, TokenValid: true,
		Outcome: outcome, Payload: minimal,
	})
	return c.JSON(fiber.Map{"received": true})
}

func strPtr(s string) *string { return &s }
