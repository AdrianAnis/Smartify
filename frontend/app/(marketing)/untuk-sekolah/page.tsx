import type { Metadata } from "next";
import { CheckList } from "@/components/marketing/lists";
import { TextColumns } from "@/components/marketing/sections";
import { ButtonLink, CtaBand, PageHero, SectionHeading } from "@/components/marketing/ui";
import { WhatsAppForm } from "@/components/marketing/WhatsAppForm";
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
    text: "Bentuk nilai dan rekapnya seragam di semua kelas.",
  },
  {
    title: "Siswa tidak perlu didaftarkan",
    text: "Mereka ikut kuis lewat tautan dari guru.",
  },
  {
    title: "Bukti penilaian tersimpan",
    text: "Rekap nilai bisa diunduh sebagai Excel atau Word.",
  },
];

export default function ForSchoolsPage() {
  return (
    <>
      <PageHero
        title="Satu sekolah,"
        accent="satu cara menyiapkan kuis"
        description="Paket Enterprise untuk SMA/SMK/MA sederajat yang ingin beberapa guru memakai Smartify sekaligus."
      >
        <ButtonLink href="#hubungi">Ceritakan kebutuhan sekolah</ButtonLink>
      </PageHero>

      <section className="site-section site-wrap" aria-labelledby="manfaat">
        <SectionHeading id="manfaat" title="Yang didapat" accent="sekolah" className="mb-10" />
        <TextColumns items={benefits} />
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
            description="Ceritakan jumlah guru dan seberapa sering kuis diadakan. Harganya menyesuaikan."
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
        title="Belum yakin? Coba dulu oleh satu guru."
        text="Paket 7 hari cukup untuk menilai apakah Smartify cocok."
      />
    </>
  );
}
