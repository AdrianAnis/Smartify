import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/marketing/LegalPage";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Kebijakan privasi",
  description: "Data apa yang dikumpulkan Smartify dari guru dan siswa, untuk apa dipakai, dan bagaimana meminta penghapusan.",
  path: "/privasi",
});

const sections: LegalSection[] = [
  {
    title: "Data guru",
    paragraphs: ["Saat guru mendaftar dan memakai Smartify, kami menyimpan:"],
    items: [
      "Nama dan alamat email. Kata sandi disimpan dalam bentuk acak yang tidak bisa dibaca ulang.",
      "Paket yang dipilih dan riwayat pembayaran. Pembayaran QRIS diproses oleh Mayar.",
      "Kuis, soal, dan hasil penilaian yang dibuat di akun tersebut.",
    ],
  },
  {
    title: "Data siswa",
    paragraphs: ["Siswa tidak membuat akun. Saat mengikuti kuis, kami menyimpan:"],
    items: [
      "Nama yang diisi sendiri oleh siswa.",
      "Jawaban, nilai, dan waktu pengerjaan.",
      "Catatan ketika siswa berpindah tab selama kuis.",
    ],
    needsReview: "Dasar hukum pemrosesan data anak dan bentuk persetujuan dari sekolah atau orang tua menurut UU Pelindungan Data Pribadi.",
  },
  {
    title: "Materi yang diunggah",
    paragraphs: [
      "Isi teks materi dikirim ke layanan AI pihak ketiga untuk menyusun soal. Foto halaman buku dibaca oleh layanan pengenal teks sebelum diproses.",
      "File aslinya tidak kami simpan. Yang tercatat adalah nama, jenis, dan ukuran file, soal yang dihasilkan, serta gambar yang dipilih guru untuk soal.",
    ],
    needsReview: "Daftar resmi penyedia layanan, lokasi pemrosesan data, dan perjanjian dengan masing-masing penyedia.",
  },
  {
    title: "Cookie",
    paragraphs: [
      "Cookie adalah catatan kecil di browser. Smartify memakainya supaya guru tetap masuk dan siswa tetap terhubung ke kuisnya. Halaman ini tidak memakai cookie iklan.",
    ],
  },
  {
    title: "Siapa yang bisa melihat",
    items: [
      "Guru melihat hasil kuis yang ia buat.",
      "Siswa hanya melihat hasilnya sendiri.",
      "Kami tidak menjual data guru maupun siswa.",
    ],
  },
  {
    title: "Menghapus data",
    paragraphs: [
      "Guru bisa menghapus kuis dari akunnya. Untuk menghapus akun atau meminta salinan data, hubungi kami lewat halaman kontak.",
    ],
    needsReview: "Lama penyimpanan data dan batas waktu penanganan permintaan penghapusan.",
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      name="Kebijakan privasi"
      title="Data apa yang kami simpan, dan untuk apa"
      description="Ditulis dengan bahasa sehari-hari supaya guru, siswa, dan orang tua bisa memahaminya."
      sections={sections}
    />
  );
}
