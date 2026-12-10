package payment

import (
	"bytes"
	_ "embed"
	"fmt"
	"strings"
	"time"

	"github.com/go-pdf/fpdf"
)

//go:embed assets/logo.png
var logoPNG []byte

const invoicePlaceholder = "[Belum diisi]"

type CompanyInfo struct {
	Name    string
	Address string
	NPWP    string
}

type InvoiceInput struct {
	Number       string
	PaidAt       time.Time
	PeriodEnd    time.Time
	CustomerName string
	CustomerMail string
	PlanName     string
	PriceIDR     int
	TotalIDR     int
	Company      CompanyInfo
}

func (i InvoiceInput) serviceFee() int {
	if fee := i.TotalIDR - i.PriceIDR; fee > 0 {
		return fee
	}
	return 0
}

func orPlaceholder(value string) string {
	if strings.TrimSpace(value) == "" {
		return invoicePlaceholder
	}
	return value
}

func formatRupiah(amount int) string {
	digits := fmt.Sprint(amount)
	var out []byte
	for i, ch := range []byte(digits) {
		if i > 0 && (len(digits)-i)%3 == 0 {
			out = append(out, '.')
		}
		out = append(out, ch)
	}
	return "Rp " + string(out)
}

var indonesianMonths = [...]string{
	"Januari", "Februari", "Maret", "April", "Mei", "Juni",
	"Juli", "Agustus", "September", "Oktober", "November", "Desember",
}

func formatDate(t time.Time) string {
	local := t.In(time.FixedZone("WIB", 7*3600))
	return fmt.Sprintf("%d %s %d", local.Day(), indonesianMonths[local.Month()-1], local.Year())
}

func RenderInvoice(in InvoiceInput) ([]byte, error) {
	pdf := fpdf.New("P", "mm", "A4", "")
	pdf.SetTitle("Invoice "+in.Number, false)
	pdf.SetAuthor("Smartify", false)
	pdf.SetMargins(20, 20, 20)
	pdf.SetAutoPageBreak(false, 20)
	tr := pdf.UnicodeTranslatorFromDescriptor("")
	pdf.AddPage()

	pdf.RegisterImageOptionsReader("logo", fpdf.ImageOptions{ImageType: "PNG"}, bytes.NewReader(logoPNG))
	pdf.ImageOptions("logo", 20, 20, 42, 0, false, fpdf.ImageOptions{ImageType: "PNG"}, 0, "")

	pdf.SetFont("Helvetica", "B", 22)
	pdf.SetTextColor(20, 30, 45)
	pdf.SetXY(110, 20)
	pdf.CellFormat(80, 10, "INVOICE", "", 1, "R", false, 0, "")
	pdf.SetFont("Helvetica", "", 10)
	pdf.SetTextColor(70, 80, 95)
	pdf.SetX(110)
	pdf.CellFormat(80, 6, tr(in.Number), "", 1, "R", false, 0, "")

	pdf.SetXY(20, 52)
	pdf.SetFont("Helvetica", "B", 10)
	pdf.SetTextColor(20, 30, 45)
	pdf.CellFormat(85, 6, "Diterbitkan oleh", "", 0, "L", false, 0, "")
	pdf.CellFormat(85, 6, "Ditagihkan kepada", "", 1, "L", false, 0, "")

	pdf.SetFont("Helvetica", "", 10)
	pdf.SetTextColor(50, 60, 75)
	top := pdf.GetY()
	pdf.SetXY(20, top)
	pdf.MultiCell(80, 5, tr(strings.Join([]string{
		orPlaceholder(in.Company.Name),
		orPlaceholder(in.Company.Address),
		"NPWP: " + orPlaceholder(in.Company.NPWP),
	}, "\n")), "", "L", false)
	leftEnd := pdf.GetY()
	pdf.SetXY(105, top)
	pdf.MultiCell(85, 5, tr(in.CustomerName+"\n"+in.CustomerMail), "", "L", false)
	pdf.SetY(maxFloat(leftEnd, pdf.GetY()) + 8)

	pdf.SetFont("Helvetica", "", 10)
	pdf.SetTextColor(50, 60, 75)
	meta := [][2]string{
		{"Tanggal pembayaran", formatDate(in.PaidAt)},
		{"Metode pembayaran", "QRIS"},
		{"Status", "LUNAS"},
	}
	for _, row := range meta {
		pdf.SetX(20)
		pdf.SetFont("Helvetica", "", 10)
		pdf.CellFormat(50, 6, row[0], "", 0, "L", false, 0, "")
		pdf.SetFont("Helvetica", "B", 10)
		pdf.CellFormat(120, 6, tr(row[1]), "", 1, "L", false, 0, "")
	}
	pdf.Ln(6)

	pdf.SetFillColor(238, 245, 250)
	pdf.SetFont("Helvetica", "B", 10)
	pdf.SetTextColor(20, 30, 45)
	pdf.SetX(20)
	pdf.CellFormat(120, 8, "Deskripsi", "B", 0, "L", true, 0, "")
	pdf.CellFormat(50, 8, "Jumlah", "B", 1, "R", true, 0, "")

	pdf.SetFont("Helvetica", "", 10)
	pdf.SetTextColor(50, 60, 75)
	pdf.SetX(20)
	pdf.CellFormat(120, 9, tr(fmt.Sprintf("Paket %s, 30 hari (%s sampai %s)", in.PlanName, formatDate(in.PaidAt), formatDate(in.PeriodEnd))), "", 0, "L", false, 0, "")
	pdf.CellFormat(50, 9, formatRupiah(in.PriceIDR), "", 1, "R", false, 0, "")
	if fee := in.serviceFee(); fee > 0 {
		pdf.SetX(20)
		pdf.CellFormat(120, 9, "Biaya layanan", "", 0, "L", false, 0, "")
		pdf.CellFormat(50, 9, formatRupiah(fee), "", 1, "R", false, 0, "")
	}

	pdf.SetFont("Helvetica", "B", 12)
	pdf.SetTextColor(20, 30, 45)
	pdf.SetX(20)
	pdf.CellFormat(120, 11, "Total dibayar", "T", 0, "L", false, 0, "")
	pdf.CellFormat(50, 11, formatRupiah(in.TotalIDR), "T", 1, "R", false, 0, "")

	pdf.SetY(262)
	pdf.SetFont("Helvetica", "", 9)
	pdf.SetTextColor(100, 110, 125)
	pdf.SetX(20)
	pdf.CellFormat(170, 5, "Invoice ini dibuat otomatis oleh sistem dan sah tanpa tanda tangan.", "", 1, "C", false, 0, "")

	if err := pdf.Error(); err != nil {
		return nil, err
	}
	var buf bytes.Buffer
	if err := pdf.Output(&buf); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

func maxFloat(a, b float64) float64 {
	if a > b {
		return a
	}
	return b
}

func InvoiceNumber(internalRef string, paidAt time.Time) string {
	short := strings.ToUpper(strings.ReplaceAll(internalRef, "-", ""))
	if len(short) > 8 {
		short = short[:8]
	}
	return fmt.Sprintf("INV-%s-%s", paidAt.UTC().Format("20060102"), short)
}
