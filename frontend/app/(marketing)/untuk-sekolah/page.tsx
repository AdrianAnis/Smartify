import type { Metadata } from "next";
import { ButtonLink, CtaBand, NumberedCard, PageHero, SectionHeading } from "@/components/marketing/ui";
import { CheckList } from "@/components/marketing/lists";
import { WhatsAppForm } from "@/components/marketing/WhatsAppForm";
import { AnalysisPanel } from "@/components/mockups/teacher";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Untuk sekolah",
  description:
    "Paket Enterprise Smartify untuk sekolah dengan banyak guru. Jumlah pembuatan soal dan harga dibicarakan sesuai kebutuhan sekolah.",
  path: "/untuk-sekolah",
});

const benefits = [
  {
    title: "Guru memakai cara yang sama",
    text: "Soal, nilai, dan rekap punya bentuk yang seragam, sehingga mudah dibandingkan antar kelas.",
  },
  {
    title: "Siswa tidak perlu didaftarkan",
    text: "Sekolah tidak perlu membuatkan akun siswa. Mereka ikut kuis lewat tautan dari guru.",
  },
  {
    title: "Bukti penilaian tersimpan",
    text: "Rekap nilai bisa diunduh sebagai Excel atau Word untuk rapat, rapor, dan arsip.",
  },
];

export default function ForSchoolsPage() {
  return (
    <>
      <PageHero
        crumbs={[{ href: "/", label: "Beranda" }, { label: "Untuk sekolah" }]}
        title="Satu sekolah,"
        accent="satu cara menyiapkan kuis"
        description="Paket Enterprise untuk sekolah yang ingin beberapa guru memakai Smartify sekaligus."
        visual={<AnalysisPanel />}
      >
        <ButtonLink href="#hubungi" arrow>
          Ceritakan kebutuhan sekolah
        </ButtonLink>
      </PageHero>

      <section className="site-section site-wrap" aria-labelledby="manfaat">
        <SectionHeading id="manfaat" title="Yang didapat" accent="sekolah" />
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {benefits.map((benefit, index) => (
            <NumberedCard key={benefit.title} number={index + 1} {...benefit} dark={index === 2} />
          ))}
        </ol>
      </section>

      <section
        id="hubungi"
        className="site-section site-wrap grid items-start gap-12 lg:grid-cols-2 lg:gap-20"
        aria-labelledby="enterprise"
      >
        <div>
          <SectionHeading
            id="enterprise"
            title="Paket Enterprise"
            description="Harganya tidak dipatok, karena kebutuhan sekolah berbeda-beda. Ceritakan jumlah guru dan kira-kira seberapa sering kuis diadakan."
          />
          <CheckList
            className="mt-7"
            items={[
              "Semua fitur Pro, termasuk remedial dan kisi-kisi",
              "Jumlah pembuatan soal sesuai kesepakatan",
              "Harga dibicarakan langsung dengan tim Smartify",
            ]}
          />
        </div>
        <WhatsAppForm
          id="sekolah"
          intro="Halo Smartify, saya ingin menanyakan paket Enterprise untuk sekolah."
          submitLabel="Kirim lewat WhatsApp"
          fields={[
            { name: "nama", label: "Nama dan jabatan", autoComplete: "name" },
            { name: "sekolah", label: "Nama sekolah", autoComplete: "organization" },
            { name: "jumlah", label: "Perkiraan jumlah guru", options: ["1 sampai 5", "6 sampai 15", "16 sampai 30", "Lebih dari 30"] },
            { name: "catatan", label: "Kebutuhan sekolah", multiline: true, optional: true },
          ]}
        />
      </section>

      <CtaBand
        title="Belum yakin untuk satu sekolah?"
        accent="Coba dulu oleh satu guru."
        text="Satu akun guru dengan paket 7 hari cukup untuk menilai apakah Smartify cocok."
        secondary={{ href: "/harga", label: "Lihat harga paket" }}
      />
    </>
  );
}
