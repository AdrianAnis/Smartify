package payment

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"time"
)

type PublicError string

func (e PublicError) Error() string { return string(e) }

type LimitError string

func (e LimitError) Error() string { return string(e) }

var ErrMayar = PublicError("Layanan pembayaran sedang bermasalah. Silakan coba beberapa saat lagi.")

type MayarClient struct {
	baseURL string
	apiKey  string
	http    *http.Client
}

func NewMayarClient(baseURL, apiKey string) *MayarClient {
	return &MayarClient{baseURL: baseURL, apiKey: apiKey, http: &http.Client{Timeout: 15 * time.Second}}
}

type PaymentRequest struct {
	ID            string `json:"id"`
	TransactionID string `json:"transactionId"`
	Link          string `json:"link"`
	PaymentDetail struct {
		QRCode struct {
			ChannelProperties struct {
				QRString string `json:"qr_string"`
			} `json:"channel_properties"`
		} `json:"qr_code"`
	} `json:"paymentDetail"`
}

func (p PaymentRequest) QRString() string {
	return p.PaymentDetail.QRCode.ChannelProperties.QRString
}

type CreatePaymentInput struct {
	Name        string
	Email       string
	Amount      int
	Description string
	ExpiredAt   time.Time
}

type RemoteTransaction struct {
	ID     string `json:"id"`
	Amount int    `json:"amount"`
	Status string `json:"status"`
}

func (m *MayarClient) CreateQrisPaymentRequest(ctx context.Context, in CreatePaymentInput) (PaymentRequest, error) {
	body := map[string]any{
		"name":          in.Name,
		"email":         in.Email,
		"amount":        in.Amount,
		"description":   in.Description,
		"expiredAt":     in.ExpiredAt.UTC().Format(time.RFC3339Nano),
		"paymentMethod": "qris",
	}
	var envelope struct {
		Data PaymentRequest `json:"data"`
	}
	if err := m.do(ctx, http.MethodPost, "/hl/v2/payments/create", body, &envelope, http.StatusOK); err != nil {
		return PaymentRequest{}, err
	}
	if envelope.Data.ID == "" || envelope.Data.TransactionID == "" || envelope.Data.Link == "" || envelope.Data.QRString() == "" {
		return PaymentRequest{}, ErrMayar
	}
	return envelope.Data, nil
}

func (m *MayarClient) GetTransaction(ctx context.Context, transactionID string) (*RemoteTransaction, error) {
	var envelope struct {
		Data RemoteTransaction `json:"data"`
	}
	path := "/hl/v2/transactions/" + url.PathEscape(transactionID)
	err := m.do(ctx, http.MethodGet, path, nil, &envelope, http.StatusOK)
	if errors.Is(err, errNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	if envelope.Data.ID == "" || envelope.Data.Status == "" {
		return nil, ErrMayar
	}
	return &envelope.Data, nil
}

var errNotFound = errors.New("tidak ditemukan")

func (m *MayarClient) do(ctx context.Context, method, path string, body any, out any, okStatus int) error {
	var reader io.Reader
	if body != nil {
		payload, err := json.Marshal(body)
		if err != nil {
			return err
		}
		reader = bytes.NewReader(payload)
	}
	req, err := http.NewRequestWithContext(ctx, method, m.baseURL+path, reader)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+m.apiKey)
	req.Header.Set("Accept", "application/json")
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}

	resp, err := m.http.Do(req)
	if err != nil {
		return ErrMayar
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusNotFound {
		return errNotFound
	}
	if resp.StatusCode != okStatus {
		return ErrMayar
	}
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return ErrMayar
	}
	if err := json.Unmarshal(raw, out); err != nil {
		return ErrMayar
	}
	return nil
}
