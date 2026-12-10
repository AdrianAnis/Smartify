import type { Metadata } from "next";
import { Hero } from "@/components/landing/Hero";
import { Features } from "@/components/landing/Features";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Pricing } from "@/components/landing/Pricing";
import { Faq } from "@/components/landing/Faq";
import { CtaSection } from "@/components/landing/CtaSection";

export const metadata: Metadata = {
  title: "Smartify | Platform kuis untuk guru",
  description:
    "Buat soal dari materi, bagikan satu tautan ke kelas, dan baca hasil siswa tanpa hitung manual.",
};

export default function Home() {
  return (
    <>
      <Hero />
      <Features />
      <HowItWorks />
      <Pricing />
      <Faq />
      <CtaSection />
    </>
  );
}
