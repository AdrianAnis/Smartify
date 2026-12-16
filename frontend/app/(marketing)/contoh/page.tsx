import type { Metadata } from "next";
import { SampleDemo } from "@/components/marketing/SampleDemo";
import { CtaBand, PageHero } from "@/components/marketing/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Contoh soal",
  description:
    "Coba contoh soal IPA, Matematika, dan Bahasa Indonesia tanpa mendaftar. Lihat dari sisi guru atau kerjakan sebagai siswa.",
  path: "/contoh",
  image: "buat-soal",
});

export default function SamplePage() {
  return (
    <>
      <PageHero
        crumbs={[{ href: "/", label: "Beranda" }, { label: "Contoh soal" }]}
        title="Coba dulu,"
        accent="tanpa mendaftar"
        description="Soal di halaman ini adalah contoh yang sudah disiapkan, bukan soal yang dibuat saat itu juga. Bentuknya sama dengan yang diterima guru dan siswa."
      />
      <div className="site-wrap pt-14">
        <SampleDemo />
      </div>
      <CtaBand
        title="Sekarang bayangkan soalnya"
        accent="dari materimu sendiri."
        text="Buat akun guru, unggah satu PDF, lalu periksa hasilnya."
        secondary={{ href: "/fitur/buat-soal", label: "Pelajari cara membuat soal" }}
      />
    </>
  );
}
