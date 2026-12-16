import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/marketing/ui";
import { WhatsAppForm } from "@/components/marketing/WhatsAppForm";
import { whatsappUrl } from "@/lib/contact";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Kontak",
  description: "Hubungi tim Smartify lewat WhatsApp untuk pertanyaan paket, kendala pembayaran, atau kerja sama sekolah.",
  path: "/kontak",
});

export default function ContactPage() {
  return (
    <>
      <PageHero
        crumbs={[{ href: "/", label: "Beranda" }, { label: "Kontak" }]}
        title="Ngobrol langsung"
        accent="dengan tim Smartify"
        description="Pertanyaan, kendala, atau masukan, semuanya lewat WhatsApp supaya mudah dilanjutkan."
      />
      <div className="site-wrap grid items-start gap-12 pb-24 pt-14 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
        <div className="grid gap-9">
          <div>
            <h2 className="text-2xl">Sudah tahu mau tanya apa?</h2>
            <p className="mt-2">Langsung buka percakapan, tanpa mengisi formulir.</p>
            <a
              href={whatsappUrl("Halo Smartify, saya ingin bertanya.")}
              target="_blank"
              rel="noopener noreferrer"
              className="site-link mt-2 inline-flex min-h-11 items-center"
            >
              Buka WhatsApp
            </a>
          </div>
          <div>
            <h2 className="text-2xl">Mungkin sudah ada jawabannya</h2>
            <p className="mt-2">Soal, kuis, nilai, dan pembayaran dibahas di halaman bantuan.</p>
            <Link href="/bantuan" className="site-link mt-2 inline-flex min-h-11 items-center">
              Cari di bantuan
            </Link>
          </div>
        </div>
        <WhatsAppForm
          id="kontak"
          intro="Halo Smartify, saya ingin menghubungi tim."
          submitLabel="Kirim lewat WhatsApp"
          fields={[
            { name: "nama", label: "Nama", autoComplete: "name" },
            {
              name: "topik",
              label: "Topik",
              options: ["Pertanyaan umum", "Kendala saat memakai", "Pembayaran", "Paket sekolah", "Masukan"],
            },
            { name: "pesan", label: "Pesan", multiline: true },
          ]}
        />
      </div>
    </>
  );
}
