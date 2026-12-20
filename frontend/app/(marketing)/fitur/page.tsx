import type { Metadata } from "next";
import Link from "next/link";
import { screens, type Screen } from "@/components/marketing/content/layar";
import { featureLinks } from "@/components/marketing/content/site";
import { TextColumns } from "@/components/marketing/sections";
import { CtaBand, PageHero, ScreenRow, SectionHeading } from "@/components/marketing/ui";
import { MAX_TAB_VIOLATIONS } from "@/lib/classroom/rules";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Fitur",
  description:
    "Buat soal dari PDF, siapkan remedial, baca nilai per topik, dan beri penjelasan ke siswa. Lihat fitur Smartify untuk guru SMA/SMK/MA sederajat.",
  path: "/fitur",
});

const featureScreens: Record<string, Screen> = {
  "/fitur/buat-soal": screens.questions,
  "/fitur/soal-remedial": screens.remedial,
  "/fitur/analisis-nilai": screens.analysis,
  "/fitur/penjelasan-siswa": screens.studentReview,
};

const extras = [
  { title: "Tautan atau kode QR", text: "Siswa membuka tautan, mengisi nama, lalu mengerjakan." },
  {
    title: "Pencatatan pindah tab",
    text: `Perpindahan tab dicatat sebagai informasi untuk guru, bukan penilaian otomatis. Pada pelanggaran ke-${MAX_TAB_VIOLATIONS}, jawaban siswa dikumpulkan otomatis.`,
  },
  { title: "Kisi-kisi dari kuis", text: "Tabel kisi-kisi untuk lampiran administrasi, ada di paket Pro." },
];

export default function FeaturesPage() {
  return (
    <>
      <PageHero
        title="Dari menyusun soal"
        accent="hingga siswa paham"
        description="Empat fitur yang dipakai berurutan dalam satu ulangan."
      />

      <div className="site-wrap grid gap-20 pt-16 sm:gap-28 sm:pt-24">
        {featureLinks.map((feature, index) => (
          <section key={feature.href} aria-labelledby={feature.glyph}>
            <ScreenRow
              id={feature.glyph}
              screen={featureScreens[feature.href]}
              title={feature.label}
              text={feature.text}
              flip={index % 2 === 1}
            >
              <Link href={feature.href} className="site-link mt-5 inline-flex min-h-11 items-center">
                Lihat fitur {feature.label.toLowerCase()}
              </Link>
            </ScreenRow>
          </section>
        ))}
      </div>

      <section className="site-section site-wrap" aria-labelledby="lainnya">
        <SectionHeading id="lainnya" title="Yang juga" accent="membantu di kelas" className="mb-10" />
        <TextColumns items={extras} />
      </section>

      <CtaBand title="Coba dengan satu bab yang sedang diajarkan." text="Membuat akun tidak dipungut biaya. Pilih paket saat Anda siap." />
    </>
  );
}
