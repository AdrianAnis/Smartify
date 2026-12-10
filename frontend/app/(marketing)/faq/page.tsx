import type { Metadata } from "next";
import { CtaSection } from "@/components/landing/CtaSection";
import { Faq } from "@/components/landing/Faq";
import { PageHeader } from "@/components/landing/PageHeader";

export const metadata: Metadata = {
  title: "FAQ | Smartify",
  description: "Jawaban untuk pertanyaan tentang akun siswa, materi soal, paket, kecurangan, dan pembayaran.",
};

export default function FaqPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/", label: "Beranda" }, { label: "FAQ" }]}
        overline="FAQ"
        title="Pertanyaan yang sering muncul sebelum kelas mulai."
        description="Kalau jawabannya belum ada di sini, daftar akun guru dan coba langsung alurnya."
      />
      <Faq />
      <CtaSection />
    </>
  );
}
