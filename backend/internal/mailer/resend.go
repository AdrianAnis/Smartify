package mailer

import (
	"bytes"
	"context"
	_ "embed"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

//go:embed logo.png
var logoPNG []byte

type Client struct {
	apiKey string
	from   string
	http   *http.Client
}

func New(apiKey, from string) *Client {
	return &Client{apiKey: apiKey, from: from, http: &http.Client{Timeout: 15 * time.Second}}
}

func escapeHTML(s string) string {
	r := strings.NewReplacer("&", "&amp;", "<", "&lt;", ">", "&gt;", `"`, "&quot;")
	return r.Replace(s)
}

func escapeAttr(s string) string {
	r := strings.NewReplacer("&", "&amp;", `"`, "&quot;", "'", "&#39;")
	return r.Replace(s)
}

func (c *Client) send(ctx context.Context, to, subject, html string) error {
	payload := map[string]any{
		"from":    c.from,
		"to":      []string{to},
		"subject": subject,
		"html":    html,
		"attachments": []map[string]any{
			{"filename": "smartify.png", "content": logoPNG, "content_id": "logo"},
		},
	}
	body, err := json.Marshal(payload)
	if err != nil {
		return err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.resend.com/emails", bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+c.apiKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 300 {
		raw, _ := io.ReadAll(io.LimitReader(resp.Body, 4<<10))
		return fmt.Errorf("resend: status %d: %s", resp.StatusCode, string(raw))
	}
	return nil
}

func renderEmail(content string) string {
	return emailHead + content + emailFoot
}

func emailButton(href, label string) string {
	return fmt.Sprintf(buttonTemplate, escapeAttr(href), label)
}

func (c *Client) SendVerificationEmail(ctx context.Context, email, code, nama string) error {
	content := fmt.Sprintf(verificationTemplate, escapeHTML(nama), code)
	return c.send(ctx, email, "Verifikasi Email Smartify - Kode OTP Anda", renderEmail(content))
}

func (c *Client) SendPasswordResetEmail(ctx context.Context, email, nama, resetURL string) error {
	content := fmt.Sprintf(resetTemplate, escapeHTML(nama), emailButton(resetURL, "Buat password baru"), escapeHTML(resetURL))
	return c.send(ctx, email, "Atur ulang password akun Smartify Anda", renderEmail(content))
}

func (c *Client) SendRenewalReminderEmail(ctx context.Context, email, nama, planName, endsAt, renewURL string) error {
	content := fmt.Sprintf(renewalTemplate, escapeHTML(nama), escapeHTML(planName), escapeHTML(endsAt), emailButton(renewURL, "Perpanjang paket"))
	return c.send(ctx, email, "Paket Smartify kamu segera berakhir", renderEmail(content))
}

const emailHead = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #ffffff; font-family: 'DM Sans', 'Segoe UI', Helvetica, Arial, sans-serif; color: #152641;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center" style="padding: 40px 24px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 440px;">
          <tr>
            <td align="left">
              <img src="cid:logo" alt="Smartify" width="132" style="display: block; margin: 0 0 32px; border: 0;">`

const emailFoot = `
              <p style="margin: 48px 0 0; font-size: 12px; line-height: 1.6; color: #5b6b80;">Smartify, pembuat soal dan kuis untuk guru.<br>Email otomatis, tidak perlu dibalas.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

const buttonTemplate = `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 32px 0;">
  <tr>
    <td style="border-radius: 8px; background-color: #0063e1;">
      <a href="%s" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 14px 24px; font-size: 16px; font-weight: 700; color: #ffffff; text-decoration: none;">%s</a>
    </td>
  </tr>
</table>`

const verificationTemplate = `
<h1 style="margin: 0 0 12px; font-size: 22px; line-height: 1.3; letter-spacing: -0.3px;">Ini kode verifikasi Anda</h1>
<p style="margin: 0; font-size: 16px; line-height: 1.6; color: #475569;">Halo %s, ketik kode ini di halaman verifikasi untuk mengaktifkan akun.</p>
<p style="margin: 24px 0; font-size: 36px; line-height: 1; font-weight: 800; letter-spacing: 4px; font-variant-numeric: tabular-nums; color: #152641;">%s</p>
<p style="margin: 0; font-size: 14px; line-height: 1.6; color: #475569;">Berlaku 15 menit. Jangan berikan kode ini ke siapa pun. Kalau Anda tidak mendaftar, abaikan saja email ini.</p>`

const resetTemplate = `
<h1 style="margin: 0 0 12px; font-size: 22px; line-height: 1.3; letter-spacing: -0.3px;">Buat password baru</h1>
<p style="margin: 0; font-size: 16px; line-height: 1.6; color: #475569;">Halo %s, ada permintaan untuk mengatur ulang password akun Smartify Anda.</p>
%s
<p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #475569;">Tautan berlaku 1 jam. Kalau bukan Anda yang meminta, abaikan saja email ini, password Anda tidak berubah.</p>
<p style="margin: 0; font-size: 12px; line-height: 1.6; color: #5b6b80;">Tombol tidak berfungsi? Salin tautan ini ke peramban:<br><span style="word-break: break-all; color: #0063e1;">%s</span></p>`

const renewalTemplate = `
<h1 style="margin: 0 0 12px; font-size: 22px; line-height: 1.3; letter-spacing: -0.3px;">Paket Anda segera berakhir</h1>
<p style="margin: 0; font-size: 16px; line-height: 1.6; color: #475569;">Halo %s, paket <strong style="color: #152641;">%s</strong> berakhir pada <strong style="color: #152641;">%s</strong>. Perpanjang supaya tetap bisa membuat kuis.</p>
%s`
