package supabase

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"time"
)

type Client struct {
	baseURL string
	key     string
	http    *http.Client
}

type APIError struct {
	Status int
	Body   string
}

func (e *APIError) Error() string {
	return fmt.Sprintf("supabase: status %d", e.Status)
}

func New(baseURL, serviceKey string) *Client {
	return &Client{
		baseURL: baseURL,
		key:     serviceKey,
		http:    &http.Client{Timeout: 15 * time.Second},
	}
}

func (c *Client) Select(ctx context.Context, table string, query url.Values, out any) error {
	return c.do(ctx, http.MethodGet, "/rest/v1/"+table, query, nil, "", out)
}

func (c *Client) Insert(ctx context.Context, table string, body any, out any) error {
	return c.do(ctx, http.MethodPost, "/rest/v1/"+table, nil, body, "return=representation", out)
}

func (c *Client) Update(ctx context.Context, table string, filter url.Values, body any, out any) error {
	return c.do(ctx, http.MethodPatch, "/rest/v1/"+table, filter, body, "return=representation", out)
}

func (c *Client) Delete(ctx context.Context, table string, filter url.Values) error {
	return c.do(ctx, http.MethodDelete, "/rest/v1/"+table, filter, nil, "", nil)
}

func (c *Client) RPC(ctx context.Context, fn string, body any, out any) error {
	return c.do(ctx, http.MethodPost, "/rest/v1/rpc/"+fn, nil, body, "", out)
}

func (c *Client) do(ctx context.Context, method, path string, query url.Values, body any, prefer string, out any) error {
	endpoint := c.baseURL + path
	if len(query) > 0 {
		endpoint += "?" + query.Encode()
	}

	var reader io.Reader
	if body != nil {
		payload, err := json.Marshal(body)
		if err != nil {
			return err
		}
		reader = bytes.NewReader(payload)
	}

	req, err := http.NewRequestWithContext(ctx, method, endpoint, reader)
	if err != nil {
		return err
	}
	req.Header.Set("apikey", c.key)
	req.Header.Set("Authorization", "Bearer "+c.key)
	req.Header.Set("Accept", "application/json")
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if prefer != "" {
		req.Header.Set("Prefer", prefer)
	}

	resp, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	raw, err := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	if err != nil {
		return err
	}
	if resp.StatusCode >= 300 {
		return &APIError{Status: resp.StatusCode, Body: string(raw)}
	}
	if out == nil || len(raw) == 0 {
		return nil
	}
	return json.Unmarshal(raw, out)
}
