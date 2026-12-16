import type { Metadata } from "next";
import { faqGroups } from "@/components/marketing/content/faq";
import { HelpSearch } from "@/components/marketing/HelpSearch";
import { JsonLd } from "@/components/marketing/JsonLd";
import { ButtonLink, PageHero } from "@/components/marketing/ui";
import { whatsappUrl } from "@/lib/contact";
import { faqJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Bantuan",
  description:
    "Jawaban seputar membuat soal, kuis tanpa akun siswa, nilai, remedial, paket, pembayaran QRIS, dan data di Smartify.",
  path: "/bantuan",
});

export default function HelpPage() {
  return (
    <>
      <JsonLd data={faqJsonLd(faqGroups.flatMap((group) => group.items))} />
      <PageHero
        crumbs={[{ href: "/", label: "Beranda" }, { label: "Bantuan" }]}
        title="Ada yang membingungkan?"
        accent="Cari di sini"
        description="Ketik satu atau dua kata, atau buka pertanyaan di tiap bagian."
      />
      <div className="site-wrap pb-24 pt-14">
        <HelpSearch groups={faqGroups} />
        <div className="mx-auto mt-16 flex max-w-3xl flex-col items-start gap-5 rounded-[28px] bg-hero p-7 sm:flex-row sm:items-center sm:justify-between sm:p-9">
          <div>
            <h2 className="text-2xl">Belum ketemu jawabannya?</h2>
            <p className="mt-2 text-base">Tulis pertanyaanmu, tim Smartify yang menjawab.</p>
          </div>
          <ButtonLink href={whatsappUrl("Halo Smartify, saya butuh bantuan tentang: ")} className="shrink-0">
            Tanya lewat WhatsApp
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
