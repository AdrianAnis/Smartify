import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { CheckList } from "@/components/marketing/lists";
import { ButtonLink, CtaBand, PageHero, SectionHeading } from "@/components/marketing/ui";
import { QuestionPhone } from "@/components/mockups/registry";
import { QuestionsPanel, ScoresPanel, UploadPanel } from "@/components/mockups/teacher";
import { MAX_MATERIAL_PHOTOS } from "@/lib/quiz/material-photos";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Cara kerja",
  description:
    "Empat langkah memakai Smartify: unggah materi, pilih jenis soal, periksa lalu bagikan, dan lihat nilai. Termasuk apa yang terjadi pada file materimu.",
  path: "/cara-kerja",
});

interface LongStep {
  title: string;
  text: string;
  points: string[];
  visual: ReactNode;
}

const steps: LongStep[] = [
  {
    title: "Unggah materi yang biasa kamu ajarkan",
    text: "Smartify membaca isi materimu, lalu menyusun soal dari sana.",
    points: [
      "Satu file PDF sampai 10 MB",
      `Atau sampai ${MAX_MATERIAL_PHOTOS} foto halaman buku`,
      "Atur jumlah soal, jenis, tingkat kesulitan, waktu, dan KKM (nilai minimal untuk lulus)",
    ],
    visual: <UploadPanel />,
  },
  {
    title: "Periksa soal satu per satu",
    text: "Soal datang lengkap dengan kunci dan penjelasan. Bagian ini tetap butuh mata guru, karena soal otomatis bisa saja keliru.",
    points: ["Edit kalimat soal dan pilihan jawaban", "Ganti kunci atau penjelasan", "Hapus soal yang tidak cocok"],
    visual: <QuestionsPanel />,
  },
  {
    title: "Bagikan tautannya ke kelas",
    text: "Kirim tautan ke grup WhatsApp kelas atau tampilkan kode QR di depan. Siswa mengisi nama dan langsung bisa ikut.",
    points: ["Tidak perlu memasang aplikasi", "Tidak perlu akun siswa", "Pindah tab saat kuis tercatat untuk guru"],
    visual: (
      <div className="h-[28rem] overflow-hidden rounded-[28px] bg-hero pt-10">
        <QuestionPhone className="mx-auto w-72 max-w-[80%]" />
      </div>
    ),
  },
  {
    title: "Baca nilainya, siapkan remedial",
    text: "Setelah kuis kamu akhiri, nilai terkumpul dan siswa bisa membaca pembahasan.",
    points: ["Lihat siapa yang belum lulus", "Temukan materi yang paling sulit", "Buat soal remedial di paket Pro"],
    visual: <ScoresPanel />,
  },
];

const materialFacts = [
  {
    title: "Dibaca untuk menyusun soal",
    text: "Isi teks materi dikirim ke layanan AI yang menyusun soal. Foto halaman buku dibaca dulu menjadi teks.",
  },
  {
    title: "File aslinya tidak kami simpan",
    text: "Yang tercatat hanya nama, jenis, dan ukuran file, ditambah soal yang dihasilkan dan gambar yang kamu pilih untuk soal.",
  },
  {
    title: "Soalnya bisa kamu hapus",
    text: "Soal dan kuis ada di akunmu. Kamu yang menentukan kapan dibagikan dan kapan dihapus.",
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        crumbs={[{ href: "/", label: "Beranda" }, { label: "Cara kerja" }]}
        title="Empat langkah,"
        accent="satu kuis selesai"
        description="Tidak ada yang perlu dipasang. Buka di browser laptop atau HP, siapkan materinya, lalu ikuti urutannya."
      >
        <ButtonLink href="/contoh" variant="dark">
          Coba contoh soal
        </ButtonLink>
      </PageHero>

      <ol className="site-wrap">
        {steps.map((step, index) => (
          <li key={step.title} className="site-section grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
            <div className={index % 2 === 1 ? "lg:order-2" : ""}>
              <p className="font-display text-6xl font-extrabold tracking-tight text-primary tabular-nums">{index + 1}</p>
              <h2 className="mt-5 text-[clamp(1.75rem,3vw,2.5rem)]">{step.title}</h2>
              <p className="mt-4 max-w-xl text-lg">{step.text}</p>
              <CheckList items={step.points} className="mt-6" />
            </div>
            <div data-reveal="" className="min-w-0">
              {step.visual}
            </div>
          </li>
        ))}
      </ol>

      <section className="mt-20 bg-hero py-20 sm:mt-28 sm:py-28" aria-labelledby="materi-saya">
        <div className="site-wrap">
          <SectionHeading id="materi-saya" title="Apa yang terjadi" accent="pada materi saya?" />
          <dl className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
            {materialFacts.map((fact) => (
              <div key={fact.title}>
                <dt className="font-display text-xl font-bold">{fact.title}</dt>
                <dd className="mt-2">{fact.text}</dd>
              </div>
            ))}
          </dl>
          <Link href="/privasi" className="site-link mt-8 inline-flex min-h-11 items-center">
            Baca kebijakan privasi
          </Link>
        </div>
      </section>

      <CtaBand
        title="Siapkan satu PDF,"
        accent="sisanya ikuti langkahnya."
        text="Mulai dengan kuis pendek 10 soal supaya mudah diperiksa."
      />
    </>
  );
}
