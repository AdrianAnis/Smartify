import type { Metadata } from "next";
import type { ReactNode } from "react";
import { REGISTER } from "@/components/marketing/content/site";
import { PilotSection } from "@/components/marketing/PilotSection";
import { ButtonLink, CtaBand, PageHero, SectionHeading } from "@/components/marketing/ui";
import { TeacherOverview } from "@/components/mockups/registry";
import { QuestionsPanel, RemedialPanel, ScoresPanel } from "@/components/mockups/teacher";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Untuk guru",
  description:
    "Contoh pemakaian Smartify untuk ulangan harian, remedial, dan UTS. Siapkan soal dari materi sendiri dan baca nilainya tanpa koreksi manual.",
  path: "/untuk-guru",
});

interface Scenario {
  id: string;
  title: string;
  story: string;
  flow: string[];
  visual: ReactNode;
}

const scenarios: Scenario[] = [
  {
    id: "ulangan-harian",
    title: "Ulangan harian besok pagi",
    story: "Bab ekosistem selesai hari ini dan kamu ingin tahu siapa yang sudah paham sebelum lanjut.",
    flow: [
      "Unggah PDF bab ekosistem dan pilih 10 sampai 20 soal.",
      "Periksa soalnya, buang yang belum diajarkan.",
      "Kirim tautan ke grup kelas saat jam pelajaran dimulai.",
    ],
    visual: <QuestionsPanel />,
  },
  {
    id: "remedial",
    title: "Remedial untuk delapan siswa",
    story: "Sebagian siswa belum mencapai KKM, kebanyakan di materi yang sama.",
    flow: [
      "Buka hasil kuis, siswa di bawah KKM sudah ditandai.",
      "Bahas lagi materi yang paling banyak salah.",
      "Buat soal baru dari materi itu dan bagikan ke mereka saja.",
    ],
    visual: <RemedialPanel />,
  },
  {
    id: "uts",
    title: "Persiapan UTS beberapa bab",
    story: "Nilai tengah semester perlu rapi karena masuk rapor dan dilihat wali kelas.",
    flow: [
      "Gabungkan materi beberapa bab menjadi satu PDF.",
      "Susun soal campuran dengan tingkat kesulitan yang sesuai.",
      "Unduh rekap nilai ke Excel atau Word untuk arsip.",
    ],
    visual: <ScoresPanel />,
  },
];

export default function ForTeachersPage() {
  return (
    <>
      <PageHero
        crumbs={[{ href: "/", label: "Beranda" }, { label: "Untuk guru" }]}
        title="Waktu koreksi,"
        accent="kembalikan untuk mengajar"
        description="Tiga keadaan yang pasti pernah kamu alami, dan cara Smartify membantu di masing-masing."
        visual={<TeacherOverview />}
      >
        <ButtonLink href={REGISTER.href} arrow>
          {REGISTER.label}
        </ButtonLink>
        <ButtonLink href="/contoh" variant="ghost">
          Coba contoh soal
        </ButtonLink>
      </PageHero>

      <div className="site-wrap">
        {scenarios.map((scenario, index) => (
          <section
            key={scenario.id}
            aria-labelledby={scenario.id}
            className="site-section grid items-center gap-10 lg:grid-cols-2 lg:gap-20"
          >
            <div className={index % 2 === 1 ? "lg:order-2" : ""}>
              <SectionHeading id={scenario.id} title={scenario.title} description={scenario.story} />
              <ol className="mt-7 grid gap-4">
                {scenario.flow.map((item, step) => (
                  <li key={item} className="flex gap-4">
                    <span className="font-display w-5 shrink-0 font-extrabold text-primary">{step + 1}</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div data-reveal="" className="min-w-0">
              {scenario.visual}
            </div>
          </section>
        ))}
      </div>

      <PilotSection />

      <CtaBand
        title="Mulai dari satu kelas,"
        accent="satu ulangan pendek."
        text="Buat akun tanpa biaya, lalu pilih paket 7 hari kalau hanya ingin mencoba."
        secondary={{ href: "/harga", label: "Lihat harga paket" }}
      />
    </>
  );
}
