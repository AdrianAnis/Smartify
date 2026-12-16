import type { Metadata } from "next";
import Link from "next/link";
import { faqGroups, homeFaqs } from "@/components/marketing/content/faq";
import { REGISTER, audienceLinks } from "@/components/marketing/content/site";
import { ArrowMark } from "@/components/marketing/icons";
import { JsonLd } from "@/components/marketing/JsonLd";
import { CheckList, FaqAccordion } from "@/components/marketing/lists";
import { PilotSection } from "@/components/marketing/PilotSection";
import { Pricing } from "@/components/marketing/Pricing";
import { BentoCard, StepFlow } from "@/components/marketing/sections";
import { Tabs } from "@/components/marketing/Tabs";
import { ButtonLink, CtaBand, NumberedCard, SectionHeading, SectionLabel } from "@/components/marketing/ui";
import { ExplanationPhone, QuestionPhone, ScorePhone, TeacherLaptop, TeacherOverview } from "@/components/mockups/registry";
import { AnalysisPanel, QuestionsPanel, RemedialPanel, ScoresPanel, UploadPanel } from "@/components/mockups/teacher";
import { SITE_NAME, SITE_URL, faqJsonLd, pageMetadata } from "@/lib/seo";
import { PLAN_BY_CODE, PLAN_CODES } from "@/lib/subscription/plans";

const description =
  "Smartify membantu guru membuat soal dari PDF materi, menyiapkan remedial, dan membaca nilai per materi. Siswa ikut tanpa akun.";

export const metadata: Metadata = pageMetadata({
  title: "Smartify, asisten kuis untuk guru Indonesia",
  description,
  path: "/",
});

const facts = [
  { title: "Tanpa akun siswa", text: "Cukup buka tautan dan isi nama" },
  { title: "PDF sampai 10 MB", text: "Atau 10 foto halaman buku" },
  { title: "Penilaian otomatis", text: "Nilai terkumpul saat kuis selesai" },
  { title: "Bayar via QRIS", text: "Dari bank atau dompet digital" },
];

const problems = [
  {
    title: "Menulis soal habis di malam hari",
    text: "Mencari bahan, menyusun pilihan jawaban, lalu mengetik kuncinya satu per satu.",
  },
  {
    title: "Koreksi menumpuk di meja",
    text: "Satu kelas 32 siswa dikali 20 soal berarti 640 jawaban yang harus diperiksa.",
  },
  {
    title: "Remedial memakai soal yang sama",
    text: "Nilainya naik, tetapi belum tentu siswa sudah paham bagian yang sulit.",
  },
];

const steps = [
  { title: "Unggah materi", text: "Pakai PDF atau foto halaman buku yang biasa kamu ajarkan.", visual: <UploadPanel /> },
  { title: "Pilih jenis soal", text: "Atur jumlah, pilihan ganda atau isian, dan tingkat kesulitannya.", visual: <StepSettings /> },
  { title: "Periksa dan bagikan", text: "Perbaiki yang perlu, lalu kirim tautannya ke grup kelas.", visual: <QuestionsPanel /> },
  { title: "Lihat hasil dan remedial", text: "Nilai terkumpul sendiri, lengkap dengan siapa yang perlu dibantu.", visual: <ScoresPanel /> },
];

const audiencePoints: Record<string, string[]> = {
  "/untuk-guru": ["Ulangan harian dari materi sendiri", "Remedial sesuai bagian yang lemah", "Rekap nilai siap diunduh"],
  "/untuk-sekolah": ["Jumlah soal sesuai kebutuhan sekolah", "Harga dibicarakan bersama", "Langsung terhubung dengan tim Smartify"],
};

function StepSettings() {
  const choices = [
    { label: "Jenis soal", options: ["Pilihan ganda", "Isian", "Campuran"], active: 2 },
    { label: "Tingkat kesulitan", options: ["Mudah", "Sedang", "Sulit"], active: 1 },
    { label: "Jumlah soal", options: ["10", "15", "20"], active: 2 },
  ];
  return (
    <div
      role="img"
      aria-label="Contoh tampilan: memilih jenis soal campuran, tingkat sedang, 20 soal"
      className="mock rounded-[18px] border border-border bg-white p-5 shadow-[0_24px_48px_-36px_rgb(11_42_111/0.5)]"
    >
      <div aria-hidden="true" className="grid gap-4">
        {choices.map((choice) => (
          <div key={choice.label}>
            <p className="text-sm font-semibold">{choice.label}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {choice.options.map((option, index) => (
                <span
                  key={option}
                  className={`rounded-md border px-3 py-2 text-sm ${
                    index === choice.active ? "border-primary bg-primary-tint font-semibold text-primary-strong" : "border-border"
                  }`}
                >
                  {option}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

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
    description,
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
  const faqTotal = faqGroups.reduce((sum, group) => sum + group.items.length, 0);
  return (
    <>
      <JsonLd data={jsonLd} />

      <header className="site-sky overflow-hidden pt-32 sm:pt-40">
        <div className="site-wrap text-center">
          <SectionLabel>Asisten kuis untuk guru Indonesia</SectionLabel>
          <h1 className="mx-auto mt-6 max-w-[17ch] sm:max-w-4xl">
            Dari materi ajar jadi soal dan remedial{" "}
            <span className="text-primary-strong">dalam hitungan menit</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-700">
            Unggah PDF atau foto buku. Smartify menyusun soal dan kuncinya, siswa mengerjakan dari HP, lalu nilainya
            terkumpul sendiri.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href={REGISTER.href} arrow>
              {REGISTER.label}
            </ButtonLink>
            <ButtonLink href="/contoh" variant="dark">
              Coba contoh soal
            </ButtonLink>
          </div>
        </div>
        <div className="site-wrap relative mt-12 h-[21rem] overflow-hidden sm:mt-16 sm:h-[26rem] lg:h-[33rem]">
          <TeacherLaptop className="site-drift-slow absolute left-0 top-3 w-[44rem] sm:w-[52rem] lg:left-[4%] lg:w-[85%]" />
          <QuestionPhone className="site-drift-fast absolute right-0 top-16 w-[10.5rem] sm:top-20 sm:w-[13rem] lg:right-[1%] lg:w-[15.5rem]" />
        </div>
      </header>

      <section aria-label="Yang perlu diketahui" className="border-y border-border bg-white">
        <dl className="site-wrap grid grid-cols-2 gap-x-6 gap-y-7 py-9 lg:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.title}>
              <dt className="font-display text-lg font-bold">{fact.title}</dt>
              <dd className="mt-0.5 text-[0.9375rem]">{fact.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="site-section site-wrap" aria-labelledby="masalah">
        <SectionHeading
          id="masalah"
          title="Mengajar itu di kelas,"
          accent="bukan di depan tumpukan koreksi"
          description="Tiga hal ini yang paling sering menyita waktu guru di luar jam mengajar."
        />
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {problems.map((problem, index) => (
            <NumberedCard key={problem.title} number={index + 1} {...problem} dark={index === 1} tall />
          ))}
        </ol>
      </section>

      <section className="site-section site-wrap" aria-labelledby="langkah">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <SectionHeading id="langkah" title="Empat langkah," accent="dari file sampai nilai" />
          <ButtonLink href="/cara-kerja" variant="ghost">
            Baca cara kerjanya
          </ButtonLink>
        </div>
        <StepFlow steps={steps} />
      </section>

      <section className="site-section site-wrap" aria-labelledby="fitur">
        <SectionHeading
          id="fitur"
          label="Fitur"
          center
          title="Semua untuk satu kuis,"
          accent="di satu tempat"
          description="Mulai dari menyusun soal sampai membantu siswa yang belum paham."
        />
        <div className="mt-12 grid gap-5 lg:grid-cols-12">
          <BentoCard
            className="lg:col-span-7"
            href="/fitur/buat-soal"
            title="Buat soal dari materi sendiri"
            text="Kunci jawaban dan penjelasan sudah ikut dibuat. Semuanya bisa diedit sebelum dibagikan."
            linkLabel="Cara membuat soal"
            visual={<QuestionsPanel className="-mb-24 rounded-b-none" />}
          />
          <BentoCard
            dark
            className="lg:col-span-5"
            href="/fitur/soal-remedial"
            title="Remedial yang tepat sasaran"
            text="Soal baru diambil dari materi yang paling banyak salah, untuk siswa yang kamu pilih."
            linkLabel="Cara menyiapkan remedial"
            visual={<RemedialPanel className="-mb-10 rounded-b-none" />}
          />
          <BentoCard
            className="lg:col-span-5"
            href="/fitur/penjelasan-siswa"
            title="Siswa tahu letak salahnya"
            text="Setelah kuis selesai, setiap nomor menampilkan kunci dan penjelasannya."
            linkLabel="Yang dilihat siswa"
            visual={
              <div className="h-80 overflow-hidden">
                <ExplanationPhone className="mx-auto w-60" />
              </div>
            }
          />
          <BentoCard
            className="lg:col-span-7"
            href="/fitur/analisis-nilai"
            title="Nilai yang langsung bisa dibaca"
            text="Lihat materi mana yang perlu diulang, tanpa menghitung satu per satu."
            linkLabel="Cara membaca nilai"
            visual={<AnalysisPanel className="-mb-6 rounded-b-none" />}
          />
        </div>
      </section>

      <section className="mt-20 bg-hero py-20 sm:mt-28 sm:py-28" aria-labelledby="langsung">
        <div className="site-wrap">
          <SectionHeading id="langsung" center title="Lihat dari dua sisi" className="mb-8" />
          <Tabs
            label="Pilih sudut pandang"
            tabs={[
              {
                label: "Layar guru",
                content: (
                  <div className="mx-auto max-w-5xl">
                    <TeacherOverview />
                    <p className="mx-auto mt-8 max-w-xl text-center">
                      Rata-rata kelas, jumlah yang lulus, dan materi tersulit tampil di satu halaman setelah kuis diakhiri.
                    </p>
                  </div>
                ),
              },
              {
                label: "Layar siswa",
                content: (
                  <div className="mx-auto max-w-4xl">
                    <div className="grid grid-cols-2 justify-items-center gap-4 md:grid-cols-3 md:gap-8">
                      <QuestionPhone className="w-full max-w-64" />
                      <ScorePhone className="w-full max-w-64" />
                      <ExplanationPhone className="hidden w-full max-w-64 md:block" />
                    </div>
                    <p className="mx-auto mt-8 max-w-xl text-center">
                      Siswa mengerjakan di browser HP, melihat nilainya sendiri, lalu membaca penjelasan tiap nomor.
                    </p>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </section>

      <section className="site-section site-wrap" aria-labelledby="untuk-siapa">
        <SectionHeading id="untuk-siapa" title="Dipakai sendiri," accent="atau satu sekolah" />
        <ul className="mt-12 grid gap-5 md:grid-cols-2">
          {audienceLinks.map((link) => (
            <li
              key={link.href}
              data-reveal=""
              className="site-lift relative flex flex-col rounded-[28px] border border-border bg-white p-7 sm:p-10"
            >
              <h3 className="text-2xl">{link.label}</h3>
              <p className="mt-2 max-w-md">{link.text}</p>
              <CheckList items={audiencePoints[link.href]} className="my-7 text-base text-foreground" />
              <Link
                href={link.href}
                className="mt-auto inline-flex min-h-11 items-center gap-2 font-semibold text-primary-strong underline-offset-4 after:absolute after:inset-0 hover:underline"
              >
                Selengkapnya {link.label.toLowerCase()}
                <ArrowMark />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="site-section site-wrap" aria-labelledby="harga">
        <SectionHeading
          id="harga"
          center
          title="Bayar saat perlu,"
          accent="tanpa langganan otomatis"
          description="Pilih masa 30 hari untuk satu bulan mengajar, atau 7 hari kalau hanya butuh untuk minggu ujian."
          className="mb-10"
        />
        <Pricing />
        <p className="mt-4 text-center">
          <Link href="/harga" className="site-link inline-flex min-h-11 items-center">
            Bandingkan isi setiap paket
          </Link>
        </p>
      </section>

      <PilotSection />

      <section className="site-section site-wrap grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16" aria-labelledby="tanya">
        <div>
          <SectionHeading id="tanya" title="Yang sering" accent="ditanyakan guru" />
          <Link href="/bantuan" className="site-link mt-5 inline-flex min-h-11 items-center">
            Buka {faqTotal} jawaban di halaman bantuan
          </Link>
        </div>
        <FaqAccordion items={homeFaqs} />
      </section>

      <CtaBand
        title="Ulangan minggu depan,"
        accent="soalnya bisa siap hari ini."
        text="Buat akun guru tanpa biaya. Kalau mau lihat dulu hasilnya, buka contoh soal tanpa mendaftar."
      />
    </>
  );
}
