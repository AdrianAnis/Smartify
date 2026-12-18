import type { Metadata } from "next";
import Link from "next/link";
import { screens, type Screen } from "@/components/marketing/content/layar";
import { TextColumns } from "@/components/marketing/sections";
import { CtaBand, PageHero, ScreenRow, SectionHeading } from "@/components/marketing/ui";
import { MAX_MATERIAL_PHOTOS } from "@/lib/quiz/material-photos";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Cara kerja",
  description:
    "Lima langkah memakai Smartify: unggah materi, atur soal, periksa, bagikan, dan baca nilai. Termasuk apa yang terjadi pada file materi ajar.",
  path: "/cara-kerja",
});

const steps: { screen: Screen; title: string; text: string }[] = [
  {
    screen: screens.upload,
    title: "Unggah materi",
    text: `Satu PDF sampai 10 MB, atau sampai ${MAX_MATERIAL_PHOTOS} foto halaman buku.`,
  },
  {
    screen: screens.settings,
    title: "Atur soalnya",
    text: "Tentukan jenis, jumlah, tingkat kesulitan, durasi, dan KKM (nilai minimal untuk lulus).",
  },
  {
    screen: screens.questions,
    title: "Periksa satu per satu",
    text: "Soal dari AI bisa keliru. Periksa sebelum dibagikan, lalu perbaiki atau hapus yang tidak sesuai.",
  },
  {
    screen: screens.studentQuestion,
    title: "Bagikan ke siswa",
    text: "Kirim tautan ke grup kelas atau tampilkan kode QR. Siswa mengisi nama, lalu mulai mengerjakan.",
  },
  {
    screen: screens.scores,
    title: "Baca nilainya",
    text: "Setelah kuis diakhiri, nilai terkumpul dan siswa bisa membaca pembahasan.",
  },
];

const materialFacts = [
  {
    title: "Dibaca untuk menyusun soal",
    text: "Isi teksnya dikirim ke layanan AI yang menyusun soal.",
  },
  {
    title: "File aslinya tidak kami simpan",
    text: "Yang tercatat hanya nama dan ukuran file, soalnya, dan gambar yang dipilih guru untuk soal.",
  },
  {
    title: "Soalnya bisa dihapus guru",
    text: "Soal dan kuis tersimpan di akun guru, dan guru yang mengaturnya.",
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        title="Dari satu PDF"
        accent="hingga rekap nilai"
        description="Lima langkah, bisa dikerjakan dari laptop atau HP."
      />

      <ol className="site-wrap grid gap-20 pt-16 sm:gap-28 sm:pt-24">
        {steps.map((step, index) => (
          <li key={step.title}>
            <ScreenRow {...step} number={index + 1} flip={index % 2 === 1} />
          </li>
        ))}
      </ol>

      <section className="site-section site-wrap" aria-labelledby="materi-saya">
        <SectionHeading id="materi-saya" title="Apa yang terjadi" accent="pada materi Anda?" className="mb-10" />
        <TextColumns items={materialFacts} />
        <Link href="/privasi" className="site-link mt-8 inline-flex min-h-11 items-center">
          Baca kebijakan privasi
        </Link>
      </section>

      <CtaBand title="Siapkan satu file PDF. Langkah berikutnya dipandu di aplikasi." text="Mulai dengan kuis pendek 10 soal supaya mudah diperiksa." />
    </>
  );
}
