import type { Metadata } from "next";
import Link from "next/link";
import { homeFaqs } from "@/components/marketing/content/faq";
import { screens, type Screen } from "@/components/marketing/content/layar";
import { REGISTER } from "@/components/marketing/content/site";
import { Glyph, type GlyphName } from "@/components/marketing/icons";
import { JsonLd } from "@/components/marketing/JsonLd";
import { CheckList, FaqAccordion } from "@/components/marketing/lists";
import { Pricing } from "@/components/marketing/Pricing";
import { DeviceShowcase } from "@/components/marketing/Screens";
import { ButtonLink, CtaBand, ScreenRow, SectionHeading } from "@/components/marketing/ui";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL, faqJsonLd, pageMetadata } from "@/lib/seo";
import { PLAN_BY_CODE, PLAN_CODES } from "@/lib/subscription/plans";

export const metadata: Metadata = pageMetadata({
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  path: "/",
});

const facts: { glyph: GlyphName; title: string; text: string }[] = [
  { glyph: "berkas", title: "PDF atau foto buku", text: "Gunakan materi ajar yang sudah Anda miliki." },
  { glyph: "hp", title: "Siswa tanpa akun", text: "Untuk kuis umum, siswa cukup membuka tautan dan mengisi nama." },
  { glyph: "qris", title: "Bayar lewat QRIS", text: "Tanpa perpanjangan otomatis." },
];

const steps: { screen: Screen; title: string; text: string }[] = [
  { screen: screens.upload, title: "Unggah materi", text: "Pilih PDF bab yang akan diujikan, lalu tentukan jumlah dan jenis soalnya." },
  { screen: screens.questions, title: "Periksa soalnya", text: "Kunci dan penjelasan sudah terisi. Soal dari AI bisa keliru, jadi periksa sebelum dibagikan." },
  { screen: screens.studentQuestion, title: "Bagikan ke kelas", text: "Siswa mengerjakan lewat HP. Perpindahan tab dicatat sebagai informasi untuk guru, bukan penilaian otomatis." },
  { screen: screens.remedial, title: "Siapkan remedial", text: "Siswa di bawah KKM (nilai minimal untuk lulus) sudah ditandai. Guru kemudian membuat soal barunya." },
];

const kelasPoints = [
  "Siswa bergabung dengan kode 6 karakter atau kode QR, lalu Anda menyetujui permintaannya.",
  "Kuis untuk kelas hanya bisa dibuka anggotanya, dan nilainya masuk ke rekap kelas.",
  "Setiap kelas punya warna dan gambar sendiri, jadi mudah dibedakan.",
];

const materiPoints = [
  "Unggah PDF materi ke kelas, lalu Smartify membaginya menjadi beberapa topik.",
  "Siswa mengisi hobi, pelajaran favorit, dan gaya bahasa yang nyaman dibaca di profilnya.",
  "Penjelasan disusun AI dari materi Anda, jadi bahasannya tetap sama dengan yang diajarkan. Materi tersimpan 90 hari.",
];

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/apple-icon.png`,
  },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    inLanguage: "id",
    description: SITE_DESCRIPTION,
    offers: PLAN_CODES.map((code) => ({
      "@type": "Offer",
      name: PLAN_BY_CODE[code].name,
      price: PLAN_BY_CODE[code].priceIdr,
      priceCurrency: "IDR",
    })),
  },
  faqJsonLd(homeFaqs),
];

export default function HomePage() {
  return (
    <>
      <JsonLd data={jsonLd} />

      <header className="site-panel site-panel-blue on-dark">
        <div className="site-wrap text-center">
          <h1 className="mx-auto max-w-3xl">Dari materi ajar jadi soal dalam hitungan menit</h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-blue-100">
            Asisten kuis untuk guru SMA, SMK, dan MA. Soal disusun dari PDF materi ajar, siswa mengerjakan lewat HP,
            dan nilai terkumpul otomatis.
          </p>
          <ButtonLink href={REGISTER.href} variant="white" className="mt-9">
            {REGISTER.label}
          </ButtonLink>
        </div>
      </header>

      <section className="site-wrap pt-16 sm:pt-24" aria-label="Tampilan Smartify">
        <DeviceShowcase />
      </section>

      <section className="site-wrap pt-16 sm:pt-24" aria-label="Yang perlu diketahui">
        <ul className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-3">
          {facts.map((fact) => (
            <li key={fact.title} className="flex items-center gap-4 sm:flex-col sm:text-center">
              <Glyph name={fact.glyph} className="shrink-0" />
              <div>
                <h2 className="text-xl tracking-tight">{fact.title}</h2>
                <p className="mt-1">{fact.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="site-section site-wrap" aria-labelledby="langkah">
        <SectionHeading id="langkah" center title="Satu ulangan," accent="empat langkah" />
        <ol className="mt-16 grid gap-20 sm:mt-24 sm:gap-28">
          {steps.map((step, index) => (
            <li key={step.title}>
              <ScreenRow {...step} number={index + 1} flip={index % 2 === 1} />
            </li>
          ))}
        </ol>
      </section>

      <section className="site-section" aria-labelledby="kelas">
        <div className="site-panel site-panel-light">
          <div className="site-wrap">
            <SectionHeading
              id="kelas"
              center
              title="Kelas untuk siswa Anda,"
              accent="materi untuk setiap siswa"
              description="Kumpulkan siswa dalam kelas, lalu bagikan kuis dan materi di satu tempat. Siswa masuk dengan akun siswa miliknya sendiri."
            />
            <div className="mt-16 grid gap-20 sm:mt-24 sm:gap-28">
              <ScreenRow
                screen={screens.classList}
                title="Satu kelas, satu kode gabung"
                text="Buat kelas untuk setiap rombel, lalu bagikan kodenya di depan kelas."
              >
                <CheckList items={kelasPoints} className="mt-6" />
              </ScreenRow>
              <ScreenRow
                flip
                screen={screens.classMaterials}
                phone={screens.studentMaterial}
                title="Materi dijelaskan ulang untuk setiap siswa"
                text="Siswa yang suka sepak bola membaca contoh tentang sepak bola. Siswa yang suka musik membaca contoh tentang musik."
              >
                <CheckList items={materiPoints} className="mt-6" />
              </ScreenRow>
            </div>
          </div>
        </div>
      </section>

      <section className="site-section site-wrap" aria-labelledby="harga">
        <SectionHeading
          id="harga"
          center
          title="Pilih paket untuk"
          accent="kelas Anda"
          description="Bayar per masa pakai, 30 hari atau 7 hari. Tidak ada langganan dan tidak ada tagihan berulang."
          className="mb-10"
        />
        <Pricing />
      </section>

      <section className="site-section site-wrap" aria-labelledby="tanya">
        <SectionHeading id="tanya" center title="Yang sering" accent="ditanyakan" className="mb-10" />
        <div className="mx-auto max-w-3xl">
          <FaqAccordion items={homeFaqs} />
          <p className="mt-8 text-center">
            <Link href="/bantuan" className="site-link inline-flex min-h-11 items-center">
              Lihat jawaban lainnya
            </Link>
          </p>
        </div>
      </section>

      <CtaBand title="Soal ulangan minggu depan bisa siap hari ini." text="Membuat akun tidak dipungut biaya. Pilih paket saat Anda siap." />
    </>
  );
}
