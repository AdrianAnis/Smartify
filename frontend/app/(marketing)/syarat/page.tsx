import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/marketing/LegalPage";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Syarat penggunaan",
  description: "Aturan memakai Smartify: akun guru, materi yang diunggah, hasil soal otomatis, paket, dan pembayaran.",
  path: "/syarat",
});

const sections: LegalSection[] = [
  {
    title: "Akun guru",
    items: [
      "Isi data yang benar saat mendaftar dan jaga kerahasiaan kata sandi.",
      "Satu akun dipakai oleh satu guru. Untuk banyak guru, tersedia paket Enterprise.",
      "Aktivitas di dalam akun menjadi tanggung jawab pemiliknya.",
    ],
  },
  {
    title: "Materi yang diunggah",
    paragraphs: [
      "Unggah materi yang memang boleh dipakai guru, misalnya bahan ajar buatan sendiri atau buku yang izinnya dimiliki sekolah.",
      "Jangan mengunggah materi yang melanggar hukum atau memuat data pribadi siswa.",
    ],
    needsReview: "Ketentuan hak cipta atas materi yang diunggah dan soal yang dihasilkan.",
  },
  {
    title: "Soal yang dibuat otomatis",
    paragraphs: [
      "Soal, kunci, dan penjelasan disusun oleh AI dan bisa keliru. Guru perlu memeriksanya sebelum membagikan ke siswa.",
      "Keputusan nilai dan kelulusan siswa tetap berada di tangan guru.",
    ],
  },
  {
    title: "Paket dan pembayaran",
    items: [
      "Paket berlaku 7 atau 30 hari. Masa pakai dihitung sejak pembayaran berhasil, atau setelah paket sebelumnya berakhir.",
      "Total pembayaran sudah termasuk biaya layanan, dan rinciannya tampil sebelum membayar.",
      "Paket tidak diperpanjang otomatis.",
    ],
    needsReview: "Ketentuan pengembalian dana dan pembatalan paket.",
  },
  {
    title: "Penggunaan yang tidak diperbolehkan",
    items: [
      "Mencoba masuk ke akun atau kuis orang lain.",
      "Mengganggu layanan, misalnya mengirim permintaan otomatis berlebihan.",
      "Memakai Smartify untuk konten yang merugikan anak.",
    ],
  },
  {
    title: "Perubahan layanan",
    paragraphs: ["Fitur dan harga bisa berubah. Paket yang sudah dibayar tetap berlaku sampai masanya habis."],
    needsReview: "Batas tanggung jawab, hukum yang berlaku, dan cara penyelesaian sengketa.",
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Aturan memakai Smartify"
      description="Ringkas dan bisa dibaca dalam beberapa menit."
      sections={sections}
    />
  );
}
