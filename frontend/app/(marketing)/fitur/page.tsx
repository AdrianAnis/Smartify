import type { Metadata } from "next";
import type { ReactNode } from "react";
import { featureLinks } from "@/components/marketing/content/site";
import { CheckList } from "@/components/marketing/lists";
import { ButtonLink, CtaBand, PageHero, SectionHeading } from "@/components/marketing/ui";
import { ExplanationPhone } from "@/components/mockups/registry";
import { AnalysisPanel, QuestionsPanel, RemedialPanel } from "@/components/mockups/teacher";
import { MAX_TAB_VIOLATIONS } from "@/lib/classroom/rules";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Fitur",
  description:
    "Buat soal dari PDF, siapkan remedial, baca nilai per materi, dan beri penjelasan ke siswa. Lihat fitur Smartify untuk guru.",
  path: "/fitur",
});

const visuals: Record<string, ReactNode> = {
  "/fitur/buat-soal": <QuestionsPanel />,
  "/fitur/soal-remedial": <RemedialPanel />,
  "/fitur/analisis-nilai": <AnalysisPanel />,
  "/fitur/penjelasan-siswa": (
    <div className="h-[26rem] overflow-hidden rounded-[28px] bg-hero pt-10">
      <ExplanationPhone className="mx-auto w-72 max-w-[80%]" />
    </div>
  ),
};

const points: Record<string, string[]> = {
  "/fitur/buat-soal": ["Pilihan ganda dan isian singkat", "Kunci dan penjelasan ikut dibuat", "Semua soal bisa diedit"],
  "/fitur/soal-remedial": ["Siswa di bawah KKM sudah ditandai", "Soal dari materi yang lemah", "Ada di paket Pro"],
  "/fitur/analisis-nilai": ["Status lulus setiap siswa", "Persentase benar per materi", "Unduh ke Excel atau Word"],
  "/fitur/penjelasan-siswa": ["Penjelasan di setiap nomor", "Terbuka setelah guru mengakhiri kuis", "Tanpa akun siswa"],
};

const extras = [
  {
    title: "Bagikan lewat tautan atau kode QR",
    text: "Siswa membuka tautan, mengisi nama, lalu mengerjakan dari HP atau komputer.",
  },
  {
    title: "Catatan pindah tab",
    text: `Saat siswa membuka tab lain, guru melihat catatannya. Pada pelanggaran ke-${MAX_TAB_VIOLATIONS}, jawabannya dikumpulkan otomatis.`,
  },
  {
    title: "Kisi-kisi dari kuis",
    text: "Susun tabel kisi-kisi dari soal yang sudah dibuat, untuk lampiran administrasi. Ada di paket Pro.",
  },
  {
    title: "Batas waktu pengerjaan",
    text: "Tentukan lamanya saat membuat kuis. Sisa waktu terlihat di layar siswa.",
  },
];

export default function FeaturesPage() {
  return (
    <>
      <PageHero
        crumbs={[{ href: "/", label: "Beranda" }, { label: "Fitur" }]}
        title="Dari menyusun soal"
        accent="sampai siswa paham"
        description="Empat fitur utama yang dipakai berurutan dalam satu kuis. Pilih yang paling ingin kamu ketahui."
      />

      <div className="site-wrap">
        {featureLinks.map((feature, index) => (
          <section
            key={feature.href}
            aria-labelledby={feature.glyph}
            className="site-section grid items-center gap-10 lg:grid-cols-2 lg:gap-20"
          >
            <div className={index % 2 === 1 ? "lg:order-2" : ""}>
              <SectionHeading id={feature.glyph} title={feature.label} description={feature.text} />
              <CheckList items={points[feature.href]} className="mt-6" />
              <ButtonLink href={feature.href} variant="ghost" className="mt-8">
                Pelajari {feature.label.toLowerCase()}
              </ButtonLink>
            </div>
            <div data-reveal="" className="min-w-0">
              {visuals[feature.href]}
            </div>
          </section>
        ))}
      </div>

      <section className="site-section site-wrap" aria-labelledby="lainnya">
        <SectionHeading id="lainnya" title="Yang juga" accent="membantu di kelas" />
        <dl className="mt-10 grid gap-x-12 gap-y-9 border-t border-border pt-10 sm:grid-cols-2">
          {extras.map((extra) => (
            <div key={extra.title}>
              <dt className="font-display text-xl font-bold">{extra.title}</dt>
              <dd className="mt-2 max-w-md">{extra.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <CtaBand
        title="Lihat soalnya dulu,"
        accent="baru putuskan."
        text="Halaman contoh berisi soal IPA, Matematika, dan Bahasa Indonesia yang bisa langsung dikerjakan."
      />
    </>
  );
}
