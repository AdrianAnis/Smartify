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
	checkoutTTL       = 60 * time.Minute
	historyLimit      = 50
	checkoutWindow    = 10 * time.Minute
	checkoutPerWindow = 5
	activateAttempts  = 3
	selectCols        = "internal_ref,user_id,plan_id,plan_code,price_amount,service_fee,amount,description,status,external_id,checkout_url,expires_at,paid_at,created_at"
)

var ErrTooManyCheckouts = LimitError("Terlalu banyak percobaan pembayaran. Coba lagi beberapa menit lagi.")

type Row struct {
	InternalRef string     `json:"internal_ref"`
	UserID      int64      `json:"user_id"`
	PlanID      string     `json:"plan_id"`
	PlanCode    *string    `json:"plan_code"`
	PriceAmount *int       `json:"price_amount"`
	ServiceFee  *int       `json:"service_fee"`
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
	PlanCode    string     `json:"planCode"`
	PriceAmount int        `json:"priceAmount"`
	ServiceFee  int        `json:"serviceFee"`
	Amount      int        `json:"amount"`
	Description string     `json:"description"`
	Status      string     `json:"status"`
	CheckoutURL *string    `json:"checkoutUrl"`
	ExpiresAt   *time.Time `json:"expiresAt"`
	PaidAt      *time.Time `json:"paidAt"`
	CreatedAt   time.Time  `json:"createdAt"`
	PeriodStart *time.Time `json:"periodStartsAt"`
	PeriodEnd   *time.Time `json:"periodEndsAt"`
	QRString    string     `json:"qrString,omitempty"`
}

func (r Row) code() subscription.PlanCode {
	if r.PlanCode != nil {
		return subscription.PlanCode(*r.PlanCode)
	}
	return subscription.PlanCode(r.PlanID + "_monthly")
}

func (r Row) breakdown() (price, fee int) {
	if r.PriceAmount != nil && r.ServiceFee != nil {
		return *r.PriceAmount, *r.ServiceFee
	}
	return r.Amount, 0
}

func toView(r Row) View {
	price, fee := r.breakdown()
	return View{
		InternalRef: r.InternalRef, PlanID: r.PlanID, PlanCode: string(r.code()), PriceAmount: price, ServiceFee: fee,
		Amount: r.Amount, Description: r.Description,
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

type Preview struct {
	PlanCode      string     `json:"planCode"`
	PlanName      string     `json:"planName"`
	Cadence       string     `json:"cadence"`
	DurationDays  int        `json:"durationDays"`
	PriceAmount   int        `json:"priceAmount"`
	ServiceFee    int        `json:"serviceFee"`
	TotalAmount   int        `json:"totalAmount"`
	Kind          string     `json:"kind"`
	StartsAt      time.Time  `json:"startsAt"`
	EndsAt        time.Time  `json:"endsAt"`
	ReplacesTier  *string    `json:"replacesTier"`
	ReplacesName  *string    `json:"replacesName"`
	ReplacedUntil *time.Time `json:"replacedUntil"`
}

func (s *Service) Preview(ctx context.Context, userID int64, code string) (Preview, error) {
	plan, quote, err := checkoutPlan(code)
	if err != nil {
		return Preview{}, err
	}
	now := s.now()
	periods, err := subscription.LoadPeriods(ctx, s.db, userID, now)
	if err != nil {
		return Preview{}, PublicError("Gagal membaca paket aktif")
	}
	window := subscription.PurchaseWindow(periods, plan, now)

	out := Preview{
		PlanCode: string(plan.Code), PlanName: plan.Name, Cadence: plan.Cadence, DurationDays: plan.DurationDays,
		PriceAmount: quote.PriceIDR, ServiceFee: quote.ServiceFeeIDR, TotalAmount: quote.TotalIDR,
		Kind: string(window.Kind), StartsAt: window.StartsAt, EndsAt: window.EndsAt,
	}
	if window.ReplacesTier != nil {
		if active := subscription.ActivePeriod(periods, now); active != nil {
			tier, name, until := string(*window.ReplacesTier), active.Plan().Name, active.EndsAt
			out.ReplacesTier, out.ReplacesName, out.ReplacedUntil = &tier, &name, &until
		}
	}
	return out, nil
}

func checkoutPlan(code string) (subscription.Plan, subscription.Quote, error) {
	if !subscription.IsCheckoutPlanCode(code) {
		return subscription.Plan{}, subscription.Quote{}, PublicError("Paket tidak tersedia untuk checkout")
	}
	plan, _ := subscription.GetPlan(subscription.PlanCode(code))
	quote, ok := subscription.QuoteFor(plan.Code)
	if !ok {
		return subscription.Plan{}, subscription.Quote{}, PublicError("Paket tidak tersedia untuk checkout")
	}
	return plan, quote, nil
}

func (s *Service) checkoutAllowed(ctx context.Context, userID int64) error {
	var rows []struct {
		InternalRef string `json:"internal_ref"`
	}
	query := url.Values{
		"select":     {"internal_ref"},
		"user_id":    {fmt.Sprintf("eq.%d", userID)},
		"created_at": {"gte." + s.now().Add(-checkoutWindow).UTC().Format(time.RFC3339Nano)},
		"limit":      {fmt.Sprint(checkoutPerWindow)},
	}
	if err := s.db.Select(ctx, "payment_transactions", query, &rows); err != nil {
		return PublicError("Gagal membuat transaksi")
	}
	if len(rows) >= checkoutPerWindow {
		return ErrTooManyCheckouts
	}
	return nil
}

func (s *Service) StartCheckout(ctx context.Context, buyer Buyer, planCode string) (View, error) {
	plan, quote, err := checkoutPlan(planCode)
	if err != nil {
		return View{}, err
	}
	if err := s.checkoutAllowed(ctx, buyer.UserID); err != nil {
		return View{}, err
	}

	internalRef := uuid.NewString()
	description := fmt.Sprintf("Smartify %s %d hari", plan.Name, plan.DurationDays)
	expiresAt := s.now().Add(checkoutTTL)

	pending := map[string]any{
		"user_id": buyer.UserID, "plan_id": string(plan.Tier), "plan_code": string(plan.Code),
		"price_amount": quote.PriceIDR, "service_fee": quote.ServiceFeeIDR, "amount": quote.TotalIDR,
		"description": description, "method": "QRIS", "status": "pending",
		"internal_ref": internalRef, "expires_at": expiresAt.UTC().Format(time.RFC3339Nano),
	}
	if err := s.db.Insert(ctx, "payment_transactions", pending, nil); err != nil {
		return View{}, PublicError("Gagal membuat transaksi")
	}
	s.audit(ctx, internalRef, buyer.UserID, nil, "pending", "checkout dibuat")

	request, err := s.mayar.CreateQrisPaymentRequest(ctx, CreatePaymentInput{
		Name: buyer.Nama, Email: buyer.Email, Amount: quote.TotalIDR, Description: description, ExpiredAt: expiresAt,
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
	view := toView(*row)
	view.QRString = request.QRString()
	return view, nil
}

func (s *Service) RefreshOwn(ctx context.Context, userID int64, internalRef string) (*View, error) {
	row, err := s.findByInternalRef(ctx, userID, internalRef)
	if err != nil || row == nil {
		return nil, err
	}
	if row.Status == "pending" {
		if err := s.settlePending(ctx, *row, "status_check"); err != nil {
			return nil, err
		}
	}
	latest, err := s.findByInternalRef(ctx, userID, internalRef)
	if err != nil || latest == nil {
		return nil, err
	}
	v := toView(*latest)
	if latest.Status == "paid" && latest.PaidAt != nil {
		if plan, ok := subscription.GetPlan(latest.code()); ok {
			start, end := s.invoicePeriod(ctx, *latest, plan)
			v.PeriodStart, v.PeriodEnd = &start, &end
		}
	}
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

	plan, ok := subscription.GetPlan(row.code())
	if !ok {
		return nil, "", PublicError("Data paket untuk invoice tidak ditemukan")
	}

	start, end := s.invoicePeriod(ctx, *row, plan)
	price, _ := row.breakdown()
	number := InvoiceNumber(row.InternalRef, *row.PaidAt)
	pdf, err := RenderInvoice(InvoiceInput{
		Number:       number,
		PaidAt:       *row.PaidAt,
		PeriodStart:  start,
		PeriodEnd:    end,
		CustomerName: buyer.Nama,
		CustomerMail: buyer.Email,
		PlanName:     plan.Name,
		Cadence:      plan.Cadence,
		PriceIDR:     price,
		TotalIDR:     row.Amount,
		Company:      company,
	})
	if err != nil {
		log.Println("invoice render error:", err)
		return nil, "", PublicError("Invoice belum bisa dibuat")
	}
	return pdf, number, nil
}

func (s *Service) invoicePeriod(ctx context.Context, row Row, plan subscription.Plan) (time.Time, time.Time) {
	var periods []subscription.Period
	query := url.Values{
		"select":                 {"id,plan_code,starts_at,ends_at"},
		"payment_transaction_id": {"eq." + row.InternalRef},
		"limit":                  {"1"},
	}
	if err := s.db.Select(ctx, "subscription_periods", query, &periods); err == nil && len(periods) > 0 {
		return periods[0].StartsAt, periods[0].EndsAt
	}
	return *row.PaidAt, row.PaidAt.AddDate(0, 0, plan.DurationDays)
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
		if r.Status == "pending" && s.pastDeadline(r) {
			r = s.settleOverdue(ctx, r)
		}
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

func (s *Service) settlePending(ctx context.Context, row Row, source string) error {
	if err := s.syncRow(ctx, row, source); err != nil {
		return err
	}
	if s.pastDeadline(row) {
		s.markExpired(ctx, row, "melewati batas waktu")
	}
	return nil
}

func (s *Service) settleOverdue(ctx context.Context, row Row) Row {
	if err := s.settlePending(ctx, row, "history_check"); err != nil {
		log.Println("status tagihan lewat batas belum bisa dipastikan:", err)
		return row
	}
	latest, err := s.findByInternalRef(ctx, row.UserID, row.InternalRef)
	if err != nil || latest == nil {
		return row
	}
	return *latest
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
	plan, ok := subscription.GetPlan(row.code())
	if !ok || !plan.Checkout {
		s.markReview(ctx, row)
		return nil
	}

	for attempt := 0; attempt < activateAttempts; attempt++ {
		now := s.now()
		periods, err := subscription.LoadPeriods(ctx, s.db, row.UserID, now)
		if err != nil {
			return PublicError("Gagal mengaktifkan paket")
		}
		window := subscription.PurchaseWindow(periods, plan, now)
		body := map[string]any{
			"p_internal_ref": row.InternalRef, "p_external_id": externalID, "p_amount": amount, "p_source": source,
			"p_plan_code": string(plan.Code), "p_starts_at": window.StartsAt.UTC().Format(time.RFC3339Nano),
			"p_ends_at": window.EndsAt.UTC().Format(time.RFC3339Nano), "p_cut_active": window.CutActive,
			"p_basis_active_id": window.ActiveID, "p_basis_last_end": formatOptionalTime(window.LastEnd),
		}
		var result string
		if err := s.db.RPC(ctx, "apply_subscription_purchase", body, &result); err != nil {
			return PublicError("Gagal mengaktifkan paket")
		}
		if result != "conflict" {
			return nil
		}
	}
	return PublicError("Gagal mengaktifkan paket")
}

func formatOptionalTime(t *time.Time) *string {
	if t == nil {
		return nil
	}
	formatted := t.UTC().Format(time.RFC3339Nano)
	return &formatted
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
