import { MAX_TAB_VIOLATIONS } from "@/lib/classroom/rules";
import { MAX_MATERIAL_PHOTOS } from "@/lib/quiz/material-photos";
import { formatRupiah } from "@/lib/subscription/plan-features";
import { PLAN_BY_CODE } from "@/lib/subscription/plans";

export interface Faq {
  question: string;
  answer: string;
}

export interface FaqGroup {
  id: string;
  title: string;
  items: Faq[];
}

const { starter_monthly: starter, pro_monthly: pro } = PLAN_BY_CODE;

const studentAccount: Faq = {
  question: "Apakah siswa perlu membuat akun?",
  answer: "Tidak. Siswa membuka tautan atau memindai kode QR dari guru, mengisi nama, lalu mengerjakan. Hanya guru yang punya akun.",
};

const material: Faq = {
  question: "Materi seperti apa yang bisa dipakai?",
  answer: `Satu file PDF sampai 10 MB, atau sampai ${MAX_MATERIAL_PHOTOS} foto halaman buku. PDF yang teksnya bisa disalin memberi hasil paling baik.`,
};

const editing: Faq = {
  question: "Apakah soalnya bisa diubah?",
  answer: "Bisa. Kalimat soal, pilihan jawaban, kunci, dan penjelasan bisa diedit. Soal yang tidak cocok bisa dihapus sebelum kuis dibagikan.",
};

const planDifference: Faq = {
  question: "Apa bedanya Starter dan Pro?",
  answer: `Starter (${formatRupiah(starter.priceIdr ?? 0)} per 30 hari) memiliki kuota pembuatan soal ${starter.generatePerPeriod} kali, masing-masing sampai ${starter.maxQuestionsPerGenerate} soal. Pro (${formatRupiah(pro.priceIdr ?? 0)} per 30 hari) memiliki kuota ${pro.generatePerPeriod} kali sampai ${pro.maxQuestionsPerGenerate} soal, ditambah soal campuran, tingkat Sulit, remedial, dan kisi-kisi.`,
};

const payment: Faq = {
  question: "Bagaimana cara membayarnya?",
  answer: `Lewat QRIS, jadi bisa dari aplikasi bank atau dompet digital yang biasa dipakai. Total sudah termasuk biaya layanan. Paket aktif setelah pembayaran berhasil.`,
};

export const pricingFaqs: Faq[] = [
  payment,
  {
    question: "Apakah paket diperpanjang otomatis?",
    answer: "Tidak. Saat masa pakai habis, tidak ada tagihan yang berjalan sendiri. Guru membayar lagi hanya jika ingin melanjutkan.",
  },
  {
    question: "Apa yang terjadi jika kuota pembuatan soal habis?",
    answer: "Kuis yang sudah dibuat tetap bisa dipakai. Pembuatan soal baru bisa dilakukan pada periode berikutnya atau setelah naik paket.",
  },
  planDifference,
  {
    question: "Apakah mendaftar dikenai biaya?",
    answer: "Tidak. Membuat akun guru tidak dipungut biaya. Paket diperlukan saat guru ingin membuat soal.",
  },
];

export const homeFaqs: Faq[] = [studentAccount, material, editing, planDifference, payment];

export const faqGroups: FaqGroup[] = [
  {
    id: "membuat-soal",
    title: "Membuat soal",
    items: [
      material,
      editing,
      {
        question: "Jenis soal apa saja yang tersedia?",
        answer: "Pilihan ganda dengan empat pilihan jawaban, dan isian singkat. Paket Pro bisa mencampur keduanya dalam satu kuis.",
      },
      {
        question: "Apakah soalnya pasti benar?",
        answer: "Belum tentu. Soal dari AI bisa keliru. AI adalah program komputer yang menyusun teks menyerupai tulisan manusia. Karena itu guru perlu memeriksa semua soal sebelum dibagikan.",
      },
    ],
  },
  {
    id: "saat-kuis",
    title: "Saat kuis berlangsung",
    items: [
      studentAccount,
      {
        question: "Bagaimana jika siswa membuka tab lain?",
        answer: `Perpindahan tab dicatat sebagai informasi untuk guru, bukan penilaian otomatis. Pada pelanggaran ke-${MAX_TAB_VIOLATIONS}, jawaban siswa itu dikumpulkan otomatis.`,
      },
      {
        question: "Kapan siswa melihat kunci jawaban?",
        answer: "Setelah guru mengakhiri kuis. Sebelum itu, kunci dan penjelasan tidak dikirim ke HP siswa.",
      },
    ],
  },
  {
    id: "nilai",
    title: "Nilai dan remedial",
    items: [
      {
        question: "Apa yang Anda lihat setelah kuis selesai?",
        answer: "Nilai setiap siswa, siapa yang sudah lulus KKM (nilai minimal untuk lulus), persentase benar per materi, dan soal yang paling sering salah.",
      },
      {
        question: "Bisakah nilai diunduh?",
        answer: "Bisa, sebagai Excel (XLSX), CSV, atau Word (DOCX).",
      },
      {
        question: "Bagaimana soal remedial dibuat?",
        answer: "Pilih kuis digital yang sudah selesai, lalu konfirmasi siswa yang ikut. Soal baru disusun dari semua topik kuis tersebut. Fitur ini ada di paket Pro.",
      },
    ],
  },
  {
    id: "paket",
    title: "Paket dan pembayaran",
    items: pricingFaqs,
  },
  {
    id: "data",
    title: "Data dan materi",
    items: [
      {
        question: "Apakah file PDF disimpan?",
        answer: "File PDF aslinya tidak disimpan. Yang tersimpan adalah nama dan ukuran file, soal yang dihasilkan, dan gambar yang dipilih guru untuk soal.",
      },
      {
        question: "Data siswa apa yang dikumpulkan?",
        answer: "Nama yang diisi siswa, jawabannya, nilainya, dan catatan pindah tab. Siswa tidak diminta email atau nomor telepon.",
      },
    ],
  },
];
