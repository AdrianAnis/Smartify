package mailer

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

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

func (c *Client) SendVerificationEmail(ctx context.Context, email, code, nama string) error {
	html := fmt.Sprintf(verificationTemplate, escapeHTML(nama), code)
	return c.send(ctx, email, "Verifikasi Email Smartify - Kode OTP Anda", html)
}

func (c *Client) SendPasswordResetEmail(ctx context.Context, email, nama, resetURL string) error {
	html := fmt.Sprintf(resetTemplate, escapeHTML(nama), escapeAttr(resetURL), escapeHTML(resetURL))
	return c.send(ctx, email, "Atur ulang password akun Smartify Anda", html)
}

func (c *Client) SendRenewalReminderEmail(ctx context.Context, email, nama, planName, endsAt, renewURL string) error {
	html := fmt.Sprintf(renewalTemplate, escapeHTML(nama), escapeHTML(planName), escapeHTML(endsAt), escapeAttr(renewURL))
	return c.send(ctx, email, "Paket Smartify kamu segera berakhir", html)
}

const renewalTemplate = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; background-color: #f5f7fa; margin: 0; padding: 24px 0;">
  <div style="max-width: 520px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 32px 28px;">
    <p style="color: #1a1a1a; margin: 0 0 16px; font-size: 18px;">Halo <strong>%s</strong>,</p>
    <p style="color: #334155; line-height: 1.6; margin: 0 0 24px; font-size: 18px;">
      Paket <strong>%s</strong> kamu berakhir pada <strong>%s</strong>. Perpanjang sekarang supaya kamu tetap bisa membuat kuis tanpa terputus.
    </p>
    <a href="%s" style="display: inline-block; background-color: #1b76ad; color: #ffffff; text-decoration: none; font-size: 18px; font-weight: bold; padding: 14px 28px; border-radius: 6px;">Perpanjang paket</a>
  </div>
</body>
</html>`

const verificationTemplate = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #f5f7fa; margin: 0; padding: 0;">
  <div style="max-width: 500px; margin: 0 auto; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
    <div style="background: linear-gradient(135deg, #4ac9ff 0%%, #2d9cdb 100%%); padding: 30px 20px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 28px;">Smartify</h1>
      <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0;">Platform Generate Quiz Digital</p>
    </div>

    <div style="padding: 30px 25px;">
      <h2 style="color: #1a1a1a; margin-top: 0;">Halo, %s!</h2>
      <p style="color: #4a5568; line-height: 1.6;">Terima kasih telah mendaftar di <strong>Smartify</strong>. Gunakan kode verifikasi di bawah ini untuk mengaktifkan akun Anda:</p>

      <div style="background-color: #f0f9ff; border: 2px dashed #4ac9ff; border-radius: 16px; padding: 20px; text-align: center; margin: 25px 0;">
        <div style="font-size: 42px; letter-spacing: 12px; font-weight: bold; color: #2d9cdb; font-family: monospace;">
          %s
        </div>
        <p style="color: #718096; margin: 12px 0 0; font-size: 12px;">Kode ini bersifat rahasia, jangan bagikan ke siapa pun</p>
      </div>

      <div style="background-color: #fff3e0; border-radius: 12px; padding: 15px; margin: 20px 0;">
        <p style="color: #e67e22; margin: 0; font-size: 14px;">
          Kode ini akan kadaluarsa dalam <strong>15 menit</strong>
        </p>
      </div>

      <p style="color: #4a5568; line-height: 1.6;">
        Jika Anda tidak merasa mendaftar di Smartify, abaikan email ini. Tidak perlu melakukan tindakan apapun.
      </p>
    </div>

    <div style="background-color: #f5f7fa; padding: 20px 25px; text-align: center; border-top: 1px solid #e2e8f0;">
      <p style="color: #a0aec0; margin: 0; font-size: 12px;">
        &copy; 2024 Smartify - Platform Generate Quiz Digital<br>
        Membantu Guru Membuat Soal dengan Mudah
      </p>
    </div>
  </div>
</body>
</html>`

const resetTemplate = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background-color: #f5f7fa; margin: 0; padding: 24px 0;">
  <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06);">
    <div style="background: linear-gradient(135deg, #4ac9ff 0%%, #2d9cdb 100%%); padding: 28px 24px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 26px;">Smartify</h1>
      <p style="color: rgba(255,255,255,0.92); margin: 8px 0 0; font-size: 14px;">Platform generate kuis digital untuk pengajar</p>
    </div>
    <div style="padding: 32px 28px;">
      <p style="color: #1a1a1a; margin: 0 0 16px; font-size: 16px;">Halo <strong>%s</strong>,</p>
      <p style="color: #4a5568; line-height: 1.65; margin: 0 0 16px; font-size: 15px;">
        Kami menerima permintaan untuk mengatur ulang password akun Smartify yang terhubung dengan alamat email ini.
      </p>
      <p style="color: #4a5568; line-height: 1.65; margin: 0 0 16px; font-size: 15px;">
        Untuk keamanan Anda, tautan di bawah hanya dapat digunakan dalam waktu terbatas dan akan menjadi tidak berlaku setelah password berhasil diubah.
      </p>
      <ul style="color: #4a5568; line-height: 1.65; margin: 0 0 20px; padding-left: 20px; font-size: 14px;">
        <li>Jika Anda yang meminta reset, silakan klik tombol di bawah.</li>
        <li>Jika Anda tidak meminta perubahan ini, abaikan email ini&mdash;akun Anda tetap aman.</li>
        <li>Jangan bagikan tautan ini kepada siapa pun.</li>
      </ul>
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin: 28px auto;">
        <tr>
          <td style="border-radius: 12px; background: linear-gradient(135deg, #4ac9ff 0%%, #2d9cdb 100%%);">
            <a href="%s" target="_blank" rel="noopener noreferrer"
              style="display: inline-block; padding: 14px 28px; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 12px;">
              Atur password baru
            </a>
          </td>
        </tr>
      </table>
      <p style="color: #718096; font-size: 13px; line-height: 1.6; margin: 0 0 8px;">
        Tombol tidak berfungsi? Salin dan tempel tautan berikut ke peramban Anda:
      </p>
      <p style="color: #2d9cdb; font-size: 12px; word-break: break-all; margin: 0;">%s</p>
      <p style="color: #a0aec0; font-size: 12px; margin: 24px 0 0;">Tautan berlaku selama 1 jam.</p>
    </div>
    <div style="background-color: #f5f7fa; padding: 20px 28px; text-align: center; border-top: 1px solid #e2e8f0;">
      <p style="color: #a0aec0; margin: 0; font-size: 12px; line-height: 1.5;">
        Email ini dikirim otomatis; mohon tidak membalas langsung ke alamat ini.<br />
        &copy; Smartify &mdash; membantu guru membuat soal dengan mudah
      </p>
    </div>
  </div>
</body>
</html>`
