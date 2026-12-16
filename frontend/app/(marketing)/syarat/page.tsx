import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/marketing/LegalPage";
import { pageMetadata } from "@/lib/seo";
import { SERVICE_FEE_RATE } from "@/lib/subscription/plans";

export const metadata: Metadata = pageMetadata({
  title: "Syarat penggunaan",
  description: "Aturan memakai Smartify: akun guru, materi yang diunggah, hasil soal otomatis, paket, dan pembayaran.",
  path: "/syarat",
});

const sections: LegalSection[] = [
  {
    title: "Akun guru",
    items: [
      "Isi data yang benar saat mendaftar dan jaga kata sandimu.",
      "Satu akun dipakai oleh satu guru. Untuk banyak guru, tersedia paket Enterprise.",
      "Aktivitas di dalam akun menjadi tanggung jawab pemiliknya.",
    ],
  },
  {
    title: "Materi yang diunggah",
    paragraphs: [
      "Unggah materi yang memang boleh kamu pakai, misalnya bahan ajar buatan sendiri atau buku yang izinnya dimiliki sekolah.",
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
      "Paket berlaku 7 atau 30 hari sejak pembayaran berhasil.",
      `Pembayaran lewat QRIS dikenai biaya layanan ${SERVICE_FEE_RATE * 100}% yang ditampilkan sebelum membayar.`,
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
      name="Syarat penggunaan"
      title="Aturan main memakai Smartify"
      description="Ringkas dan bisa dibaca dalam beberapa menit."
      sections={sections}
    />
  );
}
