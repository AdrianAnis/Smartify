package httpapi

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"

	"smartify/backend/internal/payment"
	"smartify/backend/internal/supabase"
)

type fakeWorld struct {
	mu           sync.Mutex
	rowStatus    string
	rowAmount    int
	remoteAmount int
	remoteFound  bool
	rpcCalls     []map[string]any
	patches      []string
	rowFound     bool
	planCode     string
	periods      []map[string]any
	rpcResult    string
}

func (w *fakeWorld) supabase(t *testing.T) *httptest.Server {
	return httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		w.mu.Lock()
		defer w.mu.Unlock()
		rw.Header().Set("Content-Type", "application/json")
		switch {
		case strings.HasPrefix(r.URL.Path, "/rest/v1/rpc/apply_subscription_purchase"):
			var body map[string]any
			_ = json.NewDecoder(r.Body).Decode(&body)
			w.rpcCalls = append(w.rpcCalls, body)
			result := w.rpcResult
			if result == "" {
				result = "activated"
			}
			_ = json.NewEncoder(rw).Encode(result)
		case r.URL.Path == "/rest/v1/subscription_periods" && r.Method == http.MethodGet:
			_ = json.NewEncoder(rw).Encode(w.periods)
		case r.URL.Path == "/rest/v1/payment_transactions" && r.Method == http.MethodGet:
			if !w.rowFound {
				_, _ = io.WriteString(rw, `[]`)
				return
			}
			code := w.planCode
			if code == "" {
				code = "starter_monthly"
			}
			row := map[string]any{
				"internal_ref": "11111111-1111-4111-8111-111111111111", "user_id": 7, "plan_id": strings.Split(code, "_")[0],
				"plan_code": code, "amount": w.rowAmount, "description": "Smartify", "status": w.rowStatus,
				"external_id": "tx-1", "checkout_url": "https://mayar.example/pay", "expires_at": time.Now().Add(time.Hour).UTC().Format(time.RFC3339Nano),
				"paid_at": nil, "created_at": time.Now().UTC().Format(time.RFC3339Nano),
			}
			_ = json.NewEncoder(rw).Encode([]any{row})
		case r.URL.Path == "/rest/v1/payment_transactions" && r.Method == http.MethodPatch:
			w.patches = append(w.patches, r.URL.RawQuery)
			_, _ = io.WriteString(rw, `[]`)
		default:
			_, _ = io.WriteString(rw, `[]`)
		}
	}))
}

func (w *fakeWorld) mayar(t *testing.T) *httptest.Server {
	return httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		w.mu.Lock()
		defer w.mu.Unlock()
		if !w.remoteFound {
			rw.WriteHeader(http.StatusNotFound)
			return
		}
		rw.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(rw).Encode(map[string]any{
			"data": map[string]any{"id": "tx-1", "amount": w.remoteAmount, "status": "paid"},
		})
	}))
}

func newTestApp(t *testing.T, w *fakeWorld) (*httptest.Server, *httptest.Server, func(string) *http.Response) {
	t.Helper()
	sb := w.supabase(t)
	my := w.mayar(t)
	db := supabase.New(sb.URL, "service-key")
	app := New(Deps{
		DB:           db,
		Payments:     payment.NewService(db, payment.NewMayarClient(my.URL, "api-key")),
		WebhookToken: "token-rahasia",
	})
	post := func(url string) *http.Response {
		req := httptest.NewRequest(http.MethodPost, url, strings.NewReader(`{"event":"payment.received","data":{"id":"tx-1"}}`))
		req.Header.Set("Content-Type", "application/json")
		resp, err := app.Test(req, -1)
		if err != nil {
			t.Fatal(err)
		}
		return resp
	}
	t.Cleanup(func() { sb.Close(); my.Close() })
	return sb, my, post
}

func TestWebhookRejectsWrongToken(t *testing.T) {
	w := &fakeWorld{rowFound: true, rowStatus: "pending", rowAmount: 49490, remoteFound: true, remoteAmount: 49490}
	_, _, post := newTestApp(t, w)

	resp := post("/api/payment/mayar/webhook?token=salah")
	if resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("status = %d, want 401", resp.StatusCode)
	}
	if len(w.rpcCalls) != 0 {
		t.Fatalf("aktivasi terpanggil padahal token salah")
	}
}

func TestWebhookActivatesPendingPaidTransaction(t *testing.T) {
	w := &fakeWorld{rowFound: true, rowStatus: "pending", rowAmount: 49490, remoteFound: true, remoteAmount: 49490}
	_, _, post := newTestApp(t, w)

	resp := post("/api/payment/mayar/webhook?token=token-rahasia")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status = %d, want 200", resp.StatusCode)
	}
	if len(w.rpcCalls) != 1 {
		t.Fatalf("aktivasi terpanggil %d kali, want 1", len(w.rpcCalls))
	}
	if got := w.rpcCalls[0]["p_amount"]; got != float64(49490) {
		t.Fatalf("p_amount = %v, want 49490 dari Mayar", got)
	}
	if got := w.rpcCalls[0]["p_plan_code"]; got != "starter_monthly" {
		t.Fatalf("p_plan_code = %v", got)
	}
}

func windowDays(t *testing.T, call map[string]any) float64 {
	t.Helper()
	start, err1 := time.Parse(time.RFC3339Nano, call["p_starts_at"].(string))
	end, err2 := time.Parse(time.RFC3339Nano, call["p_ends_at"].(string))
	if err1 != nil || err2 != nil {
		t.Fatalf("waktu tidak valid: %v %v", err1, err2)
	}
	return end.Sub(start).Hours() / 24
}

func TestWebhookDurationComesFromPlanCodeNotAmount(t *testing.T) {
	w := &fakeWorld{rowFound: true, rowStatus: "pending", planCode: "pro_weekly", rowAmount: 45450, remoteFound: true, remoteAmount: 45450}
	_, _, post := newTestApp(t, w)

	if resp := post("/api/payment/mayar/webhook?token=token-rahasia"); resp.StatusCode != http.StatusOK {
		t.Fatalf("status = %d, want 200", resp.StatusCode)
	}
	if len(w.rpcCalls) != 1 {
		t.Fatalf("aktivasi terpanggil %d kali, want 1", len(w.rpcCalls))
	}
	if got := windowDays(t, w.rpcCalls[0]); got != 7 {
		t.Fatalf("durasi = %v hari, want 7", got)
	}
	if w.rpcCalls[0]["p_cut_active"] != false {
		t.Fatalf("pembelian pertama tidak boleh memotong paket")
	}
}

func TestWebhookUpgradeCutsActivePeriod(t *testing.T) {
	now := time.Now().UTC()
	w := &fakeWorld{
		rowFound: true, rowStatus: "pending", planCode: "pro_weekly", rowAmount: 45450, remoteFound: true, remoteAmount: 45450,
		periods: []map[string]any{{
			"id": 9, "plan_code": "starter_monthly",
			"starts_at": now.Add(-5 * 24 * time.Hour).Format(time.RFC3339Nano), "ends_at": now.Add(25 * 24 * time.Hour).Format(time.RFC3339Nano),
		}},
	}
	_, _, post := newTestApp(t, w)

	if resp := post("/api/payment/mayar/webhook?token=token-rahasia"); resp.StatusCode != http.StatusOK {
		t.Fatalf("status = %d, want 200", resp.StatusCode)
	}
	call := w.rpcCalls[0]
	if call["p_cut_active"] != true || call["p_basis_active_id"] != float64(9) {
		t.Fatalf("upgrade harus memotong paket Starter: %v", call)
	}
	if got := windowDays(t, call); got != 7 {
		t.Fatalf("durasi = %v hari, want 7", got)
	}
}

func TestWebhookDowngradeQueuesAfterActivePeriod(t *testing.T) {
	now := time.Now().UTC()
	end := now.Add(5 * 24 * time.Hour)
	w := &fakeWorld{
		rowFound: true, rowStatus: "pending", planCode: "starter_weekly", rowAmount: 15150, remoteFound: true, remoteAmount: 15150,
		periods: []map[string]any{{
			"id": 3, "plan_code": "pro_monthly",
			"starts_at": now.Add(-25 * 24 * time.Hour).Format(time.RFC3339Nano), "ends_at": end.Format(time.RFC3339Nano),
		}},
	}
	_, _, post := newTestApp(t, w)

	if resp := post("/api/payment/mayar/webhook?token=token-rahasia"); resp.StatusCode != http.StatusOK {
		t.Fatalf("status = %d, want 200", resp.StatusCode)
	}
	call := w.rpcCalls[0]
	if call["p_cut_active"] != false {
		t.Fatalf("downgrade tidak boleh memotong paket Pro")
	}
	start, _ := time.Parse(time.RFC3339Nano, call["p_starts_at"].(string))
	if d := start.Sub(end); d < -time.Second || d > time.Second {
		t.Fatalf("paket baru mulai %v, want sekitar %v", start, end)
	}
}

func TestWebhookRetriesOnPeriodConflict(t *testing.T) {
	w := &fakeWorld{rowFound: true, rowStatus: "pending", rowAmount: 49490, remoteFound: true, remoteAmount: 49490, rpcResult: "conflict"}
	_, _, post := newTestApp(t, w)

	resp := post("/api/payment/mayar/webhook?token=token-rahasia")
	if resp.StatusCode != http.StatusInternalServerError && resp.StatusCode != http.StatusBadGateway {
		t.Fatalf("konflik terus-menerus seharusnya gagal, status = %d", resp.StatusCode)
	}
	if len(w.rpcCalls) != 3 {
		t.Fatalf("percobaan = %d, want 3", len(w.rpcCalls))
	}
}

func TestWebhookDuplicateIsIgnored(t *testing.T) {
	w := &fakeWorld{rowFound: true, rowStatus: "paid", rowAmount: 49490, remoteFound: true, remoteAmount: 49490}
	_, _, post := newTestApp(t, w)

	resp := post("/api/payment/mayar/webhook?token=token-rahasia")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status = %d, want 200", resp.StatusCode)
	}
	if len(w.rpcCalls) != 0 {
		t.Fatalf("webhook duplikat tidak boleh mengaktifkan paket lagi")
	}
}

func TestWebhookAmountMismatchMarksReview(t *testing.T) {
	w := &fakeWorld{rowFound: true, rowStatus: "pending", rowAmount: 49490, remoteFound: true, remoteAmount: 1000}
	_, _, post := newTestApp(t, w)

	resp := post("/api/payment/mayar/webhook?token=token-rahasia")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status = %d, want 200", resp.StatusCode)
	}
	if len(w.rpcCalls) != 0 {
		t.Fatalf("nominal tidak sama tidak boleh mengaktifkan paket")
	}
	if len(w.patches) == 0 || !strings.Contains(w.patches[0], "status=eq.pending") {
		t.Fatalf("transaksi tidak ditandai untuk ditinjau: %v", w.patches)
	}
}

func TestWebhookUnknownTransactionDoesNothing(t *testing.T) {
	w := &fakeWorld{rowFound: false, remoteFound: true, remoteAmount: 49490}
	_, _, post := newTestApp(t, w)

	resp := post("/api/payment/mayar/webhook?token=token-rahasia")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status = %d, want 200", resp.StatusCode)
	}
	if len(w.rpcCalls) != 0 {
		t.Fatalf("transaksi tidak dikenal tidak boleh mengaktifkan paket")
	}
}

func TestWebhookRejectsInvalidPayload(t *testing.T) {
	w := &fakeWorld{rowFound: true, rowStatus: "pending", rowAmount: 49490, remoteFound: true, remoteAmount: 49490}
	sb := w.supabase(t)
	my := w.mayar(t)
	defer sb.Close()
	defer my.Close()
	db := supabase.New(sb.URL, "service-key")
	app := New(Deps{DB: db, Payments: payment.NewService(db, payment.NewMayarClient(my.URL, "k")), WebhookToken: "token-rahasia"})

	req := httptest.NewRequest(http.MethodPost, "/api/payment/mayar/webhook?token=token-rahasia", strings.NewReader(`{"event":"x"}`))
	req.Header.Set("Content-Type", "application/json")
	resp, err := app.Test(req, -1)
	if err != nil {
		t.Fatal(err)
	}
	if resp.StatusCode != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", resp.StatusCode)
	}
}
