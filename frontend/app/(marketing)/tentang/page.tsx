import type { Metadata } from "next";
import { CtaBand, PageHero, SectionHeading } from "@/components/marketing/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Tentang Smartify",
  description:
    "Smartify dibuat di Indonesia untuk membantu guru menyiapkan soal, remedial, dan membaca hasil belajar tanpa pekerjaan berulang.",
  path: "/tentang",
});

const principles = [
  {
    title: "Guru yang memutuskan",
    text: "Soal selalu melewati mata guru sebelum sampai ke siswa. Smartify menyiapkan draf, bukan menggantikan penilaianmu.",
  },
  {
    title: "Siswa tidak dibebani",
    text: "Siswa hanya mengisi nama. Tidak ada email, kata sandi, atau aplikasi yang harus dipasang.",
  },
  {
    title: "Bicara apa adanya",
    text: "Soal otomatis bisa keliru, dan kami mengatakannya. Kalau suatu fitur belum ada, kami tidak menulisnya di halaman ini.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        crumbs={[{ href: "/", label: "Beranda" }, { label: "Tentang Smartify" }]}
        title="Dibuat untuk guru"
        accent="yang waktunya selalu kurang"
        description="Smartify adalah asisten kuis berbahasa Indonesia. Tugasnya mengerjakan bagian yang berulang, supaya guru punya waktu untuk bagian yang butuh guru."
      />
      <section className="site-section site-wrap grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16" aria-labelledby="alasan">
        <SectionHeading id="alasan" title="Kenapa" accent="kami membuatnya" />
        <div className="space-y-5 text-lg">
          <p>
            Membuat kuis yang baik butuh waktu: membaca ulang materi, menyusun pilihan jawaban, mengetik kunci, lalu
            memeriksa hasilnya. Setelah itu masih ada remedial, yang sering terpaksa memakai soal lama karena tidak
            sempat menulis yang baru.
          </p>
          <p>
            Smartify merangkai pekerjaan itu dalam satu alur. Materi diunggah sekali, soal diperiksa guru, siswa
            mengerjakan, dan hasilnya dipakai untuk menentukan apa yang perlu diajarkan lagi.
          </p>
        </div>
      </section>
      <section className="site-section site-wrap" aria-labelledby="pegangan">
        <SectionHeading id="pegangan" title="Yang kami pegang" />
        <dl className="mt-10 grid gap-9 border-t border-border pt-10 md:grid-cols-3 md:gap-12">
          {principles.map((principle) => (
            <div key={principle.title}>
              <dt className="font-display text-xl font-bold">{principle.title}</dt>
              <dd className="mt-2">{principle.text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <CtaBand
        title="Punya masukan"
        accent="dari ruang kelasmu?"
        text="Smartify masih terus diperbaiki, dan cerita guru yang memakainya paling membantu."
        secondary={{ href: "/kontak", label: "Hubungi kami" }}
      />
    </>
  );
}
