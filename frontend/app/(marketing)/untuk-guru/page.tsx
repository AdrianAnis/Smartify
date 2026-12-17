import type { Metadata } from "next";
import { screens } from "@/components/marketing/content/layar";
import { REGISTER } from "@/components/marketing/content/site";
import { ButtonLink, CtaBand, PageHero, ScreenRow } from "@/components/marketing/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Untuk guru SMA/SMK/MA",
  description:
    "Pemakaian Smartify untuk ulangan harian, remedial, dan UTS di SMA/SMK/MA sederajat. Siapkan soal dari materi sendiri dan baca nilainya tanpa koreksi manual.",
  path: "/untuk-guru",
});

const scenarios = [
  {
    id: "ulangan-harian",
    screen: screens.questions,
    title: "Ulangan harian besok pagi",
    text: "Unggah PDF bab pewarisan sifat, pilih 10 sampai 20 soal, lalu buang yang belum diajarkan.",
  },
  {
    id: "remedial",
    screen: screens.remedial,
    title: "Remedial untuk sebagian siswa",
    text: "Siswa di bawah KKM sudah dicentang. Soal barunya diambil dari topik yang sering salah.",
  },
  {
    id: "uts",
    screen: screens.scores,
    title: "UTS dari beberapa bab",
    text: "Gabungkan materinya dalam satu PDF, lalu unduh rekap nilai ke Excel atau Word.",
  },
];

export default function ForTeachersPage() {
  return (
    <>
      <PageHero
        title="Waktu koreksi,"
        accent="kembalikan untuk mengajar"
        description="Tiga keadaan yang biasa dihadapi guru SMA/SMK/MA, dan cara Smartify membantu."
      >
        <ButtonLink href={REGISTER.href}>{REGISTER.label}</ButtonLink>
      </PageHero>

      <div className="site-wrap grid gap-20 pt-16 sm:gap-28 sm:pt-24">
        {scenarios.map((scenario, index) => (
          <section key={scenario.id} aria-labelledby={scenario.id}>
            <ScreenRow {...scenario} flip={index % 2 === 1} />
          </section>
        ))}
      </div>

      <CtaBand title="Mulai dari satu kelas, satu ulangan pendek." text="Pilih paket 7 hari kalau hanya ingin mencoba." />
    </>
  );
}
