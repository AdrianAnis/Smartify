package payment

import (
	"bytes"
	"strings"
	"testing"
	"time"
)

func sampleInput() InvoiceInput {
	paid := time.Date(2026, 12, 10, 3, 0, 0, 0, time.UTC)
	return InvoiceInput{
		Number:       "INV-20261210-AB12CD34",
		PaidAt:       paid,
		PeriodEnd:    paid.Add(30 * 24 * time.Hour),
		CustomerName: "Guru Contoh",
		CustomerMail: "guru@example.com",
		PlanName:     "Pro",
		PriceIDR:     149000,
		TotalIDR:     149000,
	}
}

func TestRenderInvoiceProducesPDF(t *testing.T) {
	out, err := RenderInvoice(sampleInput())
	if err != nil {
		t.Fatalf("render gagal: %v", err)
	}
	if !bytes.HasPrefix(out, []byte("%PDF-")) || len(out) < 1000 {
		t.Fatalf("hasil bukan PDF yang wajar (%d byte)", len(out))
	}
}

func TestRenderInvoiceHandlesServiceFeeAndCompany(t *testing.T) {
	in := sampleInput()
	in.TotalIDR = 150490
	in.Company = CompanyInfo{Name: "PT Contoh", Address: "Jl. Mawar 1", NPWP: "00.000.000.0-000.000"}
	if _, err := RenderInvoice(in); err != nil {
		t.Fatalf("render dengan biaya layanan gagal: %v", err)
	}
	if got := in.serviceFee(); got != 1490 {
		t.Fatalf("biaya layanan = %d, harapannya 1490", got)
	}
}

func TestServiceFeeNeverNegative(t *testing.T) {
	in := sampleInput()
	in.TotalIDR = 100
	if in.serviceFee() != 0 {
		t.Fatal("biaya layanan tidak boleh negatif")
	}
}

func TestFormatRupiah(t *testing.T) {
	cases := map[int]string{0: "Rp 0", 490: "Rp 490", 49000: "Rp 49.000", 150490: "Rp 150.490", 1250000: "Rp 1.250.000"}
	for amount, want := range cases {
		if got := formatRupiah(amount); got != want {
			t.Errorf("formatRupiah(%d) = %q, want %q", amount, got, want)
		}
	}
}

func TestInvoiceNumberAndPlaceholder(t *testing.T) {
	paid := time.Date(2026, 12, 10, 3, 0, 0, 0, time.UTC)
	if got := InvoiceNumber("ab12cd34-0000-0000-0000-000000000000", paid); got != "INV-20261210-AB12CD34" {
		t.Fatalf("nomor invoice = %q", got)
	}
	if !strings.Contains(orPlaceholder(" "), "Belum diisi") {
		t.Fatal("data perusahaan kosong harus memakai placeholder yang jelas")
	}
}
