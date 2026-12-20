import type { ReactNode } from "react";
import { Footer } from "@/components/marketing/Footer";
import { siteFonts } from "@/components/marketing/fonts";
import { Navbar } from "@/components/marketing/Navbar";
import { Reveal } from "@/components/marketing/Reveal";
import { WhatsAppButton } from "@/components/marketing/WhatsAppButton";
import "@/components/marketing/site.css";

export default function MarketingLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className={`site ${siteFonts}`}>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-(--r) focus:bg-white focus:px-5 focus:py-3 focus:font-semibold focus:text-primary-strong"
      >
        Langsung ke isi halaman
      </a>
      <Navbar />
      <main id="konten">{children}</main>
      <Footer />
      <WhatsAppButton />
      <Reveal />
    </div>
  );
}
