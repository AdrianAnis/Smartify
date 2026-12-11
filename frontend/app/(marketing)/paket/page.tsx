import type { Metadata } from "next";
import Link from "next/link";
import { CtaSection } from "@/components/landing/CtaSection";
import { PageHeader } from "@/components/landing/PageHeader";
import { Pricing } from "@/components/landing/Pricing";

export const metadata: Metadata = {
  title: "Paket | Smartify",
  description:
    "Paket Starter dan Pro tersedia bulanan (30 hari) atau mingguan (7 hari). Enterprise untuk sekolah dengan kebutuhan khusus.",
};

const paymentSteps = [
  "Pilih paket Starter atau Pro setelah mendaftar.",
  "Bayar lewat QRIS melalui Mayar.",
  "Paket aktif setelah pembayaran berhasil. Riwayat transaksi tersimpan di halaman Billing.",
];

export default function PricingPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/", label: "Beranda" }, { label: "Paket" }]}
        overline="Paket"
        title="Mulai dari Starter, naik ke Pro saat kelasmu butuh lebih banyak."
        description="Starter dan Pro tersedia bulanan (30 hari) atau mingguan (7 hari). Kuota generate dan batas nomor soal tertulis di setiap kartu paket."
      />

      <Pricing />

      <section className="landing-section landing-container" aria-labelledby="payment-title">
        <div className="lp-split-heading">
          <span className="landing-overline">Pembayaran</span>
          <h2 id="payment-title" className="lp-section-title">Dari pilih paket sampai aktif</h2>
        </div>
        <ol className="lp-numbered-grid lp-numbered-grid-three">
          {paymentSteps.map((step, index) => (
            <li key={step} data-number={`0${index + 1}`} className="lp-card lp-ghost-number">
              <span className="landing-step-number">0{index + 1}</span>
              <p>{step}</p>
            </li>
          ))}
        </ol>
        <p className="lp-note-block">
          Ada pertanyaan tentang kuota atau pembayaran? Baca juga <Link href="/faq">halaman FAQ</Link>.
        </p>
      </section>

      <CtaSection />
    </>
  );
}
