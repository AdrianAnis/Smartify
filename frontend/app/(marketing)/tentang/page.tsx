import type { Metadata } from "next";
import Link from "next/link";
import type { TitledText } from "@/components/marketing/content/fitur";
import { TextColumns } from "@/components/marketing/sections";
import { ButtonLink, CtaBand, PageHero, SectionHeading } from "@/components/marketing/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Tentang Smartify dan rencana pengembangannya",
  description:
    "Smartify dimulai dari kuis untuk guru SMA/SMK/MA sederajat dan menuju satu platform belajar mengajar. Lihat visi dan fitur yang sedang disiapkan.",
  path: "/tentang",
  image: "tentang",
});

interface Phase {
  name: string;
  status: "done" | "next" | "later";
  items: TitledText[];
}

const roadmap: Phase[] = [
  {
    name: "Sudah bisa dipakai",
    status: "done",
    items: [
      {
        title: "Kuis dari materi ajar",
        text: "Buat soal dari PDF atau foto buku, bagikan ke siswa, baca nilainya, lalu siapkan remedial.",
      },
    ],
  },
  {
    name: "Segera hadir",
    status: "next",
    items: [
      {
        title: "Kelas AI",
        text: "Guru memilih materi, lalu Smartify menyiapkan penjelasannya. Bahasa dan contoh disesuaikan dengan kemampuan tiap siswa. Siswa yang cepat paham bisa maju, dan yang butuh bantuan tetap bisa mengikuti.",
      },
      {
        title: "Deteksi jawaban kertas",
        text: "Guru memotret lembar jawaban siswa. Smartify membaca tulisan tangannya dan menyiapkan hasil koreksi. Nilai akhir tetap ditentukan guru.",
      },
    ],
  },
  {
    name: "Tahap berikutnya",
    status: "later",
    items: [
      {
        title: "LMS sekolah terpusat",
        text: "LMS adalah ruang kelas digital milik sekolah. Materi, kuis, tugas, dan nilai disimpan di satu tempat. Nilai dihitung otomatis, dan rekap per siswa atau per materi bisa dibuka kapan saja.",
      },
      {
        title: "Smartify Student",
        text: "Ruang belajar mandiri untuk siswa. Mereka bisa membaca materi, berlatih, dan mengulang bagian yang belum dipahami. Latihannya mengikuti kemampuan dan minat masing-masing.",
      },
      {
        title: "Fitur dari masukan sekolah",
        text: "Fitur untuk guru dan siswa akan terus bertambah, berdasarkan masukan sekolah yang memakai Smartify.",
      },
    ],
  },
];

const principles: TitledText[] = [
  { title: "Guru yang memutuskan", text: "Setiap soal diperiksa guru sebelum sampai ke siswa." },
  { title: "Siswa tidak dibebani", text: "Ikut kuis cukup dengan mengisi nama." },
  { title: "Terbuka tentang batasan", text: "Soal dari AI bisa keliru, dan kami menyampaikannya." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        title="Satu tempat untuk"
        accent="mengajar dan belajar"
        description="Smartify dimulai dari kuis untuk guru SMA/SMK/MA sederajat. Tujuan akhirnya membantu seluruh proses belajar mengajar, dari sisi guru maupun siswa."
      >
        <ButtonLink href="#roadmap">Lihat rencana pengembangan</ButtonLink>
      </PageHero>

      <section className="site-section site-wrap grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16" aria-labelledby="alasan">
        <SectionHeading id="alasan" title="Mengapa" accent="Smartify dibuat" />
        <p className="text-lg">
          Menyusun soal, mengetik kunci, mengoreksi, lalu menyiapkan remedial menghabiskan waktu yang seharusnya dipakai
          untuk mengajar. Kami mulai dari pekerjaan itu: materi diunggah sekali, soal diperiksa guru, dan hasilnya
          menunjukkan apa yang perlu diajarkan lagi.
        </p>
      </section>

      <section className="site-section site-wrap" aria-labelledby="visi">
        <div className="rounded-(--r) bg-primary-tint px-6 py-14 text-center sm:px-16 sm:py-20" data-reveal="">
          <h2 id="visi" className="text-xl tracking-tight text-primary-strong sm:text-xl">
            Visi kami
          </h2>
          <p className="font-display mx-auto mt-5 max-w-3xl text-[clamp(1.5rem,3vw,2.25rem)] font-bold leading-snug tracking-tight">
            Menjadi platform pendidikan terpusat dan semi otomatis untuk semua proses belajar mengajar.
          </p>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-700">
            Semi otomatis berarti sistem mengerjakan yang berulang, dan guru tetap mengambil keputusan. Dengan cara ini
            kami ingin membantu sekolah beralih ke digital selangkah demi selangkah.
          </p>
        </div>
      </section>

      <section className="site-section site-wrap" aria-labelledby="roadmap">
        <SectionHeading
          id="roadmap"
          title="Rencana pengembangan"
          accent="Smartify"
          description="Urutannya bisa berubah mengikuti kebutuhan sekolah."
          className="mb-12 sm:mb-16"
        />
        <ol>
          {roadmap.map((phase) => (
            <li key={phase.name} className="site-phase" data-status={phase.status}>
              <h3 className="text-xl text-primary-strong">{phase.name}</h3>
              <ul className="grid gap-9">
                {phase.items.map((item) => (
                  <li key={item.title}>
                    <h4 className="text-2xl font-bold leading-tight tracking-tight">{item.title}</h4>
                    <p className="mt-2 max-w-2xl">{item.text}</p>
                    {phase.status === "done" && (
                      <Link href="/fitur" className="site-link mt-2 inline-flex min-h-11 items-center">
                        Lihat fitur yang ada sekarang
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section className="site-section site-wrap" aria-labelledby="prinsip">
        <SectionHeading id="prinsip" title="Prinsip" accent="kerja kami" className="mb-10" />
        <TextColumns items={principles} />
      </section>

      <CtaBand title="Mulai dari satu kuis di satu kelas." text="Membuat akun tidak dipungut biaya. Pilih paket saat Anda siap." />
    </>
  );
}
