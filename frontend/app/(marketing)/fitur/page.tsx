import type { Metadata } from "next";
import { CtaSection } from "@/components/landing/CtaSection";
import { Features } from "@/components/landing/Features";
import { PageHeader } from "@/components/landing/PageHeader";

export const metadata: Metadata = {
  title: "Fitur | Smartify",
  description:
    "Generate soal dari materi, kuis kelas tanpa akun siswa, dan analisis hasil per siswa serta per topik.",
};

export default function FeaturesPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/", label: "Beranda" }, { label: "Fitur" }]}
        overline="Fitur"
        title="Dari bahan ajar sampai rekap nilai, dalam satu alur."
        description="Tiga bagian utama Smartify. Setiap bagian bisa kamu pelajari lebih dalam, termasuk langkah dan batasannya."
      />
      <Features />
      <CtaSection />
    </>
  );
}
