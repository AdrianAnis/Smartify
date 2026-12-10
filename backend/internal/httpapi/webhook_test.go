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
}

func (w *fakeWorld) supabase(t *testing.T) *httptest.Server {
	return httptest.NewServer(http.HandlerFunc(func(rw http.ResponseWriter, r *http.Request) {
		w.mu.Lock()
		defer w.mu.Unlock()
		rw.Header().Set("Content-Type", "application/json")
		switch {
		case strings.HasPrefix(r.URL.Path, "/rest/v1/rpc/activate_paid_transaction"):
			var body map[string]any
			_ = json.NewDecoder(r.Body).Decode(&body)
			w.rpcCalls = append(w.rpcCalls, body)
			_, _ = io.WriteString(rw, `"activated"`)
		case r.URL.Path == "/rest/v1/payment_transactions" && r.Method == http.MethodGet:
			if !w.rowFound {
				_, _ = io.WriteString(rw, `[]`)
				return
			}
			row := map[string]any{
				"internal_ref": "11111111-1111-4111-8111-111111111111", "user_id": 7, "plan_id": "starter",
				"amount": w.rowAmount, "description": "Smartify Starter 30 hari", "status": w.rowStatus,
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
	w := &fakeWorld{rowFound: true, rowStatus: "pending", rowAmount: 49000, remoteFound: true, remoteAmount: 49000}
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
	w := &fakeWorld{rowFound: true, rowStatus: "pending", rowAmount: 49000, remoteFound: true, remoteAmount: 49000}
	_, _, post := newTestApp(t, w)

	resp := post("/api/payment/mayar/webhook?token=token-rahasia")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status = %d, want 200", resp.StatusCode)
	}
	if len(w.rpcCalls) != 1 {
		t.Fatalf("aktivasi terpanggil %d kali, want 1", len(w.rpcCalls))
	}
	if got := w.rpcCalls[0]["p_amount"]; got != float64(49000) {
		t.Fatalf("p_amount = %v, want 49000 dari Mayar", got)
	}
}

func TestWebhookDuplicateIsIgnored(t *testing.T) {
	w := &fakeWorld{rowFound: true, rowStatus: "paid", rowAmount: 49000, remoteFound: true, remoteAmount: 49000}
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
	w := &fakeWorld{rowFound: true, rowStatus: "pending", rowAmount: 49000, remoteFound: true, remoteAmount: 1000}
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
	w := &fakeWorld{rowFound: false, remoteFound: true, remoteAmount: 49000}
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
	w := &fakeWorld{rowFound: true, rowStatus: "pending", rowAmount: 49000, remoteFound: true, remoteAmount: 49000}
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
