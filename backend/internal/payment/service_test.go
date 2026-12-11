package payment

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"

	"smartify/backend/internal/supabase"
)

type checkoutWorld struct {
	mu          sync.Mutex
	recentCount int
	inserted    []map[string]any
	mayarBodies []map[string]any
}

func (w *checkoutWorld) servers(t *testing.T) (*Service, func()) {
	t.Helper()
	sb := httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		w.mu.Lock()
		defer w.mu.Unlock()
		rw.Header().Set("Content-Type", "application/json")
		switch {
		case r.URL.Path == "/rest/v1/subscription_periods":
			_, _ = io.WriteString(rw, `[]`)
		case r.URL.Path == "/rest/v1/payment_transactions" && r.Method == http.MethodPost:
			var body map[string]any
			_ = json.NewDecoder(r.Body).Decode(&body)
			w.inserted = append(w.inserted, body)
			_, _ = io.WriteString(rw, `[]`)
		case r.URL.Path == "/rest/v1/payment_transactions" && r.Method == http.MethodGet && r.URL.Query().Get("created_at") != "":
			rows := make([]map[string]any, w.recentCount)
			for i := range rows {
				rows[i] = map[string]any{"internal_ref": "x"}
			}
			_ = json.NewEncoder(rw).Encode(rows)
		case r.URL.Path == "/rest/v1/payment_transactions" && r.Method == http.MethodGet:
			_ = json.NewEncoder(rw).Encode([]map[string]any{{
				"internal_ref": "11111111-1111-4111-8111-111111111111", "user_id": 7, "plan_id": "starter", "plan_code": "starter_weekly",
				"price_amount": 15000, "service_fee": 150, "amount": 15150, "description": "d", "status": "pending",
				"created_at": "2026-12-11T00:00:00Z",
			}})
		default:
			_, _ = io.WriteString(rw, `[]`)
		}
	}))
	my := httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		var body map[string]any
		_ = json.NewDecoder(r.Body).Decode(&body)
		w.mu.Lock()
		w.mayarBodies = append(w.mayarBodies, body)
		w.mu.Unlock()
		rw.Header().Set("Content-Type", "application/json")
		_, _ = io.WriteString(rw, `{"data":{"id":"a","transactionId":"tx","link":"https://mayar.example/p","paymentDetail":{"qr_code":{"channel_properties":{"qr_string":"000201-qris"}}}}}`)
	}))
	db := supabase.New(sb.URL, "k")
	return NewService(db, NewMayarClient(my.URL, "k")), func() { sb.Close(); my.Close() }
}

func TestStartCheckoutChargesServerComputedTotal(t *testing.T) {
	w := &checkoutWorld{}
	svc, closeAll := w.servers(t)
	defer closeAll()

	view, err := svc.StartCheckout(context.Background(), Buyer{UserID: 7, Email: "a@b.c", Nama: "A"}, "starter_weekly")
	if err != nil {
		t.Fatal(err)
	}
	if view.QRString != "000201-qris" {
		t.Fatalf("kode QRIS = %q", view.QRString)
	}
	if len(w.inserted) != 1 {
		t.Fatalf("transaksi tersimpan = %d", len(w.inserted))
	}
	row := w.inserted[0]
	if row["amount"] != float64(15150) || row["price_amount"] != float64(15000) || row["service_fee"] != float64(150) || row["plan_code"] != "starter_weekly" {
		t.Fatalf("baris transaksi = %v", row)
	}
	if w.mayarBodies[0]["amount"] != float64(15150) {
		t.Fatalf("nominal ke Mayar = %v", w.mayarBodies[0]["amount"])
	}
}

func TestStartCheckoutRejectsUnknownPlanCodes(t *testing.T) {
	w := &checkoutWorld{}
	svc, closeAll := w.servers(t)
	defer closeAll()

	for _, code := range []string{"", "starter", "pro", "enterprise", "pro_yearly", "free"} {
		if _, err := svc.StartCheckout(context.Background(), Buyer{UserID: 7}, code); err == nil {
			t.Errorf("kode %q seharusnya ditolak", code)
		}
	}
	if len(w.inserted) != 0 || len(w.mayarBodies) != 0 {
		t.Fatalf("kode tak dikenal tidak boleh membuat transaksi")
	}
}

func TestStartCheckoutLimitsToFivePerTenMinutes(t *testing.T) {
	w := &checkoutWorld{recentCount: 5}
	svc, closeAll := w.servers(t)
	defer closeAll()

	_, err := svc.StartCheckout(context.Background(), Buyer{UserID: 7}, "pro_monthly")
	if !errors.Is(err, ErrTooManyCheckouts) {
		t.Fatalf("err = %v, want ErrTooManyCheckouts", err)
	}
	if len(w.inserted) != 0 {
		t.Fatalf("transaksi tetap dibuat padahal melewati batas")
	}

	w.recentCount = 4
	if _, err := svc.StartCheckout(context.Background(), Buyer{UserID: 7}, "pro_monthly"); err != nil {
		t.Fatalf("percobaan ke-5 seharusnya lolos: %v", err)
	}
}

func TestPreviewDescribesPurchaseWithoutPeriods(t *testing.T) {
	w := &checkoutWorld{}
	svc, closeAll := w.servers(t)
	defer closeAll()

	p, err := svc.Preview(context.Background(), 7, "pro_weekly")
	if err != nil {
		t.Fatal(err)
	}
	if p.TotalAmount != 45450 || p.ServiceFee != 450 || p.Kind != "new" || p.DurationDays != 7 || p.ReplacesTier != nil {
		t.Fatalf("preview = %+v", p)
	}
	if strings.Contains(p.PlanName, "1%") {
		t.Fatalf("nama paket tidak boleh memuat persentase")
	}
	if _, err := svc.Preview(context.Background(), 7, "enterprise"); err == nil {
		t.Fatalf("enterprise tidak boleh punya preview checkout")
	}
}

func TestListOwnCancelsOverdueChargesOnlyWhenMayarAnswers(t *testing.T) {
	cases := []struct {
		name        string
		expiresAt   string
		mayarStatus int
		want        string
	}{
		{"lewat batas dan belum dibayar", "2000-01-01T00:00:00Z", http.StatusOK, "expired"},
		{"belum lewat batas", "2999-01-01T00:00:00Z", http.StatusOK, "pending"},
		{"Mayar tidak bisa dihubungi", "2000-01-01T00:00:00Z", http.StatusBadGateway, "pending"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			status := "pending"
			sb := httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
				rw.Header().Set("Content-Type", "application/json")
				if r.URL.Path != "/rest/v1/payment_transactions" {
					_, _ = io.WriteString(rw, `[]`)
					return
				}
				if r.Method == http.MethodPatch {
					status = "expired"
				}
				_ = json.NewEncoder(rw).Encode([]map[string]any{{
					"internal_ref": "11111111-1111-4111-8111-111111111111", "user_id": 7, "plan_id": "pro", "amount": 149000,
					"status": status, "external_id": "tx", "expires_at": tc.expiresAt, "created_at": "2000-01-01T00:00:00Z",
				}})
			}))
			defer sb.Close()
			my := httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, _ *http.Request) {
				rw.WriteHeader(tc.mayarStatus)
				_, _ = io.WriteString(rw, `{"data":{"id":"tx","amount":149000,"status":"created"}}`)
			}))
			defer my.Close()

			views, err := NewService(supabase.New(sb.URL, "k"), NewMayarClient(my.URL, "k")).ListOwn(context.Background(), 7)
			if err != nil {
				t.Fatal(err)
			}
			if len(views) != 1 || views[0].Status != tc.want {
				t.Fatalf("riwayat = %+v, ingin status %q", views, tc.want)
			}
		})
	}
}
