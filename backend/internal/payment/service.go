package payment

import (
	"context"
	"fmt"
	"log"
	"net/url"
	"time"

	"github.com/google/uuid"

	"smartify/backend/internal/subscription"
	"smartify/backend/internal/supabase"
)

const (
	checkoutTTL  = 60 * time.Minute
	historyLimit = 50
	selectCols   = "internal_ref,user_id,plan_id,amount,description,status,external_id,checkout_url,expires_at,paid_at,created_at"
)

type Row struct {
	InternalRef string     `json:"internal_ref"`
	UserID      int64      `json:"user_id"`
	PlanID      string     `json:"plan_id"`
	Amount      int        `json:"amount"`
	Description string     `json:"description"`
	Status      string     `json:"status"`
	ExternalID  *string    `json:"external_id"`
	CheckoutURL *string    `json:"checkout_url"`
	ExpiresAt   *time.Time `json:"expires_at"`
	PaidAt      *time.Time `json:"paid_at"`
	CreatedAt   time.Time  `json:"created_at"`
}

type View struct {
	InternalRef string     `json:"internalRef"`
	PlanID      string     `json:"planId"`
	Amount      int        `json:"amount"`
	Description string     `json:"description"`
	Status      string     `json:"status"`
	CheckoutURL *string    `json:"checkoutUrl"`
	ExpiresAt   *time.Time `json:"expiresAt"`
	PaidAt      *time.Time `json:"paidAt"`
	CreatedAt   time.Time  `json:"createdAt"`
}

func toView(r Row) View {
	return View{
		InternalRef: r.InternalRef, PlanID: r.PlanID, Amount: r.Amount, Description: r.Description,
		Status: r.Status, CheckoutURL: r.CheckoutURL, ExpiresAt: r.ExpiresAt, PaidAt: r.PaidAt, CreatedAt: r.CreatedAt,
	}
}

type Service struct {
	db    *supabase.Client
	mayar *MayarClient
	now   func() time.Time
}

func NewService(db *supabase.Client, mayar *MayarClient) *Service {
	return &Service{db: db, mayar: mayar, now: time.Now}
}

type Buyer struct {
	UserID int64
	Email  string
	Nama   string
}

func (s *Service) StartCheckout(ctx context.Context, buyer Buyer, planID string) (View, error) {
	plan, ok := subscription.GetPlan(subscription.PlanID(planID))
	if !ok || !plan.Checkout || plan.PriceIDR == nil {
		return View{}, PublicError("Paket tidak tersedia untuk checkout")
	}

	internalRef := uuid.NewString()
	description := fmt.Sprintf("Smartify %s 30 hari", plan.Name)
	expiresAt := s.now().Add(checkoutTTL)

	pending := map[string]any{
		"user_id": buyer.UserID, "plan_id": string(plan.ID), "amount": *plan.PriceIDR,
		"description": description, "method": "QRIS", "status": "pending",
		"internal_ref": internalRef, "expires_at": expiresAt.UTC().Format(time.RFC3339Nano),
	}
	if err := s.db.Insert(ctx, "payment_transactions", pending, nil); err != nil {
		return View{}, PublicError("Gagal membuat transaksi")
	}
	s.audit(ctx, internalRef, buyer.UserID, nil, "pending", "checkout dibuat")

	request, err := s.mayar.CreateQrisPaymentRequest(ctx, CreatePaymentInput{
		Name: buyer.Nama, Email: buyer.Email, Amount: *plan.PriceIDR, Description: description, ExpiredAt: expiresAt,
	})
	if err != nil {
		s.markStatus(ctx, internalRef, "failed", "pending")
		s.audit(ctx, internalRef, buyer.UserID, strPtr("pending"), "failed", "gagal membuat tagihan Mayar")
		return View{}, err
	}

	patch := map[string]any{
		"external_id": request.TransactionID, "checkout_url": request.Link,
		"updated_at": s.now().UTC().Format(time.RFC3339Nano),
	}
	if err := s.db.Update(ctx, "payment_transactions", eq("internal_ref", internalRef), patch, nil); err != nil {
		return View{}, PublicError("Gagal menyimpan tagihan")
	}

	row, err := s.findByInternalRef(ctx, buyer.UserID, internalRef)
	if err != nil || row == nil {
		return View{}, PublicError("Gagal membaca transaksi")
	}
	return toView(*row), nil
}

func (s *Service) RefreshOwn(ctx context.Context, userID int64, internalRef string) (*View, error) {
	row, err := s.findByInternalRef(ctx, userID, internalRef)
	if err != nil || row == nil {
		return nil, err
	}
	if row.Status == "pending" {
		if row.ExternalID != nil {
			if err := s.syncRow(ctx, *row, "status_check"); err != nil {
				return nil, err
			}
		}
		latest, err := s.findByInternalRef(ctx, userID, internalRef)
		if err != nil {
			return nil, err
		}
		if latest != nil && latest.Status == "pending" && s.pastDeadline(*latest) {
			s.markExpired(ctx, *latest, "melewati batas waktu")
		}
	}
	latest, err := s.findByInternalRef(ctx, userID, internalRef)
	if err != nil || latest == nil {
		return nil, err
	}
	v := toView(*latest)
	return &v, nil
}

var ErrInvoiceNotAvailable = PublicError("Invoice hanya tersedia untuk pembayaran yang sudah lunas")

func (s *Service) InvoiceFor(ctx context.Context, buyer Buyer, internalRef string, company CompanyInfo) ([]byte, string, error) {
	row, err := s.findByInternalRef(ctx, buyer.UserID, internalRef)
	if err != nil {
		return nil, "", err
	}
	if row == nil {
		return nil, "", nil
	}
	if row.Status != "paid" || row.PaidAt == nil {
		return nil, "", ErrInvoiceNotAvailable
	}

	plan, ok := subscription.GetPlan(subscription.PlanID(row.PlanID))
	if !ok || plan.PriceIDR == nil {
		return nil, "", PublicError("Data paket untuk invoice tidak ditemukan")
	}

	number := InvoiceNumber(row.InternalRef, *row.PaidAt)
	pdf, err := RenderInvoice(InvoiceInput{
		Number:       number,
		PaidAt:       *row.PaidAt,
		PeriodEnd:    row.PaidAt.Add(subscription.PeriodDays * 24 * time.Hour),
		CustomerName: buyer.Nama,
		CustomerMail: buyer.Email,
		PlanName:     plan.Name,
		PriceIDR:     *plan.PriceIDR,
		TotalIDR:     row.Amount,
		Company:      company,
	})
	if err != nil {
		log.Println("invoice render error:", err)
		return nil, "", PublicError("Invoice belum bisa dibuat")
	}
	return pdf, number, nil
}

func (s *Service) HandleMayarEvent(ctx context.Context, externalID string) (bool, error) {
	row, err := s.findByExternalID(ctx, externalID)
	if err != nil {
		return false, err
	}
	if row == nil {
		return false, nil
	}
	if row.Status == "pending" {
		if err := s.syncRow(ctx, *row, "mayar_webhook"); err != nil {
			return true, err
		}
	}
	return true, nil
}

func (s *Service) ListOwn(ctx context.Context, userID int64) ([]View, error) {
	var rows []Row
	query := url.Values{
		"select": {selectCols}, "user_id": {fmt.Sprintf("eq.%d", userID)},
		"order": {"created_at.desc"}, "limit": {fmt.Sprint(historyLimit)},
	}
	if err := s.db.Select(ctx, "payment_transactions", query, &rows); err != nil {
		return nil, PublicError("Gagal memuat riwayat")
	}
	views := make([]View, 0, len(rows))
	for _, r := range rows {
		views = append(views, toView(r))
	}
	return views, nil
}

func (s *Service) RecordEvent(ctx context.Context, ev Event) {
	if err := s.db.Insert(ctx, "payment_events", ev, nil); err != nil {
		log.Println("payment event tidak tersimpan")
	}
}

type Event struct {
	EventName  *string `json:"event_name"`
	ExternalID *string `json:"external_id"`
	TokenValid bool    `json:"token_valid"`
	Outcome    string  `json:"outcome"`
	Detail     *string `json:"detail"`
	Payload    any     `json:"payload"`
}

func (s *Service) syncRow(ctx context.Context, row Row, source string) error {
	if row.ExternalID == nil {
		return nil
	}
	remote, err := s.mayar.GetTransaction(ctx, *row.ExternalID)
	if err != nil {
		return err
	}
	if remote == nil {
		return nil
	}
	switch {
	case remote.Status == "paid" && remote.Amount != row.Amount:
		s.markReview(ctx, row)
	case remote.Status == "paid":
		return s.activate(ctx, row, *row.ExternalID, remote.Amount, source)
	case remote.Status == "expired":
		s.markExpired(ctx, row, "status Mayar "+remote.Status)
	}
	return nil
}

func (s *Service) activate(ctx context.Context, row Row, externalID string, amount int, source string) error {
	var result string
	body := map[string]any{
		"p_internal_ref": row.InternalRef, "p_external_id": externalID,
		"p_amount": amount, "p_source": source,
	}
	if err := s.db.RPC(ctx, "activate_paid_transaction", body, &result); err != nil {
		return PublicError("Gagal mengaktifkan paket")
	}
	return nil
}

func (s *Service) markExpired(ctx context.Context, row Row, reason string) {
	var updated []Row
	patch := map[string]any{"status": "expired", "updated_at": s.now().UTC().Format(time.RFC3339Nano)}
	filter := eq("internal_ref", row.InternalRef)
	filter.Set("status", "eq.pending")
	if err := s.db.Update(ctx, "payment_transactions", filter, patch, &updated); err != nil {
		return
	}
	if len(updated) > 0 {
		s.audit(ctx, row.InternalRef, row.UserID, strPtr("pending"), "expired", reason)
	}
}

func (s *Service) markReview(ctx context.Context, row Row) {
	filter := eq("internal_ref", row.InternalRef)
	filter.Set("status", "eq.pending")
	patch := map[string]any{"status": "review", "updated_at": s.now().UTC().Format(time.RFC3339Nano)}
	var updated []Row
	if err := s.db.Update(ctx, "payment_transactions", filter, patch, &updated); err != nil {
		return
	}
	if len(updated) > 0 {
		s.audit(ctx, row.InternalRef, row.UserID, strPtr("pending"), "review", "nominal Mayar tidak sama")
	}
}

func (s *Service) markStatus(ctx context.Context, internalRef, status, from string) {
	filter := eq("internal_ref", internalRef)
	filter.Set("status", "eq."+from)
	patch := map[string]any{"status": status, "updated_at": s.now().UTC().Format(time.RFC3339Nano)}
	_ = s.db.Update(ctx, "payment_transactions", filter, patch, nil)
}

func (s *Service) pastDeadline(row Row) bool {
	return row.ExpiresAt != nil && !row.ExpiresAt.After(s.now())
}

func (s *Service) audit(ctx context.Context, internalRef string, userID int64, oldStatus *string, newStatus, reason string) {
	entry := map[string]any{
		"internal_ref": internalRef, "user_id": userID,
		"old_status": oldStatus, "new_status": newStatus, "reason": reason,
	}
	_ = s.db.Insert(ctx, "payment_audit_logs", entry, nil)
}

func (s *Service) findByInternalRef(ctx context.Context, userID int64, internalRef string) (*Row, error) {
	filter := eq("internal_ref", internalRef)
	filter.Set("user_id", fmt.Sprintf("eq.%d", userID))
	filter.Set("select", selectCols)
	return s.findOne(ctx, filter)
}

func (s *Service) findByExternalID(ctx context.Context, externalID string) (*Row, error) {
	filter := url.Values{"external_id": {"eq." + externalID}, "select": {selectCols}}
	return s.findOne(ctx, filter)
}

func (s *Service) findOne(ctx context.Context, filter url.Values) (*Row, error) {
	filter.Set("limit", "1")
	var rows []Row
	if err := s.db.Select(ctx, "payment_transactions", filter, &rows); err != nil {
		return nil, PublicError("Gagal membaca transaksi")
	}
	if len(rows) == 0 {
		return nil, nil
	}
	return &rows[0], nil
}

func eq(column, value string) url.Values {
	return url.Values{column: {"eq." + value}}
}

func strPtr(s string) *string { return &s }
