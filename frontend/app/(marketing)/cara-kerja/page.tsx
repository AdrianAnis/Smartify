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
    "Cara memakai Smartify untuk kuis, kelas, dan materi: langkah guru membuat kuis dan mengelola kelas, langkah siswa bergabung dan membaca penjelasan materi, serta apa yang terjadi pada file materi ajar.",
  path: "/cara-kerja",
});

type Step = { screen: Screen; title: string; text: string };

const quizSteps: Step[] = [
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
    text: "Kirim tautan ke grup kelas atau tampilkan kode QR. Untuk kuis umum, siswa cukup mengisi nama. Kuis untuk kelas hanya bisa dibuka anggota kelas itu.",
  },
  {
    screen: screens.scores,
    title: "Baca nilainya",
    text: "Setelah kuis diakhiri, nilai terkumpul dan siswa bisa membaca pembahasan.",
  },
];

const classSteps: Step[] = [
  {
    screen: screens.classList,
    title: "Buat kelas",
    text: "Isi nama kelas, jenjang, mata pelajaran, dan jumlah siswa paling banyak. Setiap kelas mendapat kode 6 karakter dan kode QR.",
  },
  {
    screen: screens.classMembers,
    title: "Terima siswa yang meminta bergabung",
    text: "Siswa yang memasukkan kode masuk ke daftar permintaan. Periksa nama dan emailnya, lalu terima. Siswa baru bisa membuka kelas setelah Anda setujui.",
  },
  {
    screen: screens.classMaterials,
    title: "Unggah materi ke kelas",
    text: "Unggah PDF materi, lalu Smartify membaginya menjadi beberapa topik. Setiap unggahan memakai 1 kuota generate. Pastikan materinya tidak berisi data pribadi siswa.",
  },
  {
    screen: screens.classRecap,
    title: "Baca rekap nilai kelas",
    text: "Nilai setiap kuis kelas yang sudah selesai masuk ke rekap, lengkap dengan rata-rata dan jumlah remedial tiap siswa. Rekapnya bisa diunduh sebagai CSV.",
  },
];

const studentSteps: Step[] = [
  {
    screen: screens.studentProfile,
    title: "Daftar, lalu isi profil singkat",
    text: "Siswa membuat akun sebagai siswa, lalu memilih hobi, pelajaran favorit, dan gaya bahasa yang nyaman dibaca. Profil ini dipakai untuk memilih contoh dalam penjelasan.",
  },
  {
    screen: screens.studentJoin,
    title: "Gabung ke kelas",
    text: "Siswa memasukkan kode 6 karakter dari guru atau memindai kode QR kelas, lalu menunggu guru menerima permintaannya.",
  },
  {
    screen: screens.studentMaterial,
    title: "Baca penjelasan materi",
    text: "Siswa membuka materi di kelas dan memilih topik. Contohnya diambil dari hobi siswa, sedangkan isinya tetap dari materi yang Anda unggah. Setiap topik ditutup dengan pertanyaan latihan beserta jawabannya.",
  },
  {
    screen: screens.studentScore,
    title: "Kerjakan kuis kelas dan lihat nilai",
    text: "Kuis untuk kelas muncul di halaman kelas siswa. Setelah Anda menutup kuis, siswa melihat nilai dan pembahasan setiap soal.",
  },
];

const flows: { id: string; title: string; accent: string; description: string; steps: Step[] }[] = [
  {
    id: "alur-kuis",
    title: "Membuat kuis",
    accent: "dari satu PDF",
    description: "Lima langkah dari materi ajar sampai nilai terkumpul.",
    steps: quizSteps,
  },
  {
    id: "alur-kelas",
    title: "Mengelola kelas",
    accent: "dan materinya",
    description: "Yang Anda lakukan sebagai guru, dari membuat kelas sampai membaca rekap nilai.",
    steps: classSteps,
  },
  {
    id: "alur-siswa",
    title: "Yang dilakukan",
    accent: "siswa Anda",
    description: "Dari mendaftar sampai membaca penjelasan materi yang disusun untuk dirinya.",
    steps: studentSteps,
  },
];

const materialFacts = [
  {
    title: "Dibaca untuk menyusun soal dan penjelasan",
    text: "Isi teksnya dikirim ke layanan AI yang menyusun soal, atau yang membagi materi kelas menjadi topik dan penjelasan.",
  },
  {
    title: "File aslinya tidak kami simpan",
    text: "Untuk kuis, yang tercatat hanya nama dan ukuran file, soalnya, dan gambar yang dipilih guru. Untuk materi kelas, teksnya disimpan 90 hari supaya siswa bisa membaca penjelasannya.",
  },
  {
    title: "Guru yang mengaturnya",
    text: "Soal, kuis, dan materi kelas tersimpan di akun guru, dan guru bisa menghapusnya.",
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        title="Dari satu PDF"
        accent="hingga rekap nilai"
        description="Langkah membuat kuis, mengelola kelas, dan yang dilakukan siswa. Semuanya bisa dikerjakan dari laptop atau HP."
      />

      {flows.map((flow) => (
        <section key={flow.id} className="site-section site-wrap" aria-labelledby={flow.id}>
          <SectionHeading id={flow.id} title={flow.title} accent={flow.accent} description={flow.description} className="mb-14 sm:mb-20" />
          <ol className="grid gap-20 sm:gap-28">
            {flow.steps.map((step, index) => (
              <li key={step.title}>
                <ScreenRow {...step} number={index + 1} flip={index % 2 === 1} />
              </li>
            ))}
          </ol>
        </section>
      ))}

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
