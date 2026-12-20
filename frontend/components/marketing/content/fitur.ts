import type { Faq } from "./faq";

export interface TitledText {
  title: string;
  text: string;
}

export interface FeaturePage {
  slug: string;
  name: string;
  title: string;
  accent: string;
  description: string;
  metaDescription: string;
  pro?: boolean;
  benefitsTitle: string;
  benefits: TitledText[];
  controlTitle: string;
  control: string[];
  faqs: Faq[];
  cta: { title: string; text: string };
}

export const featurePages: FeaturePage[] = [
  {
    slug: "buat-soal",
    name: "Buat soal",
    title: "Ubah materi ajar",
    accent: "jadi soal siap pakai",
    description:
      "Unggah PDF atau foto halaman buku. Soal, kunci, dan penjelasannya disusun, lalu guru memeriksanya.",
    metaDescription:
      "Buat soal pilihan ganda dan isian singkat untuk SMA/SMK/MA sederajat dari PDF atau foto halaman buku, lengkap dengan kunci jawaban dan penjelasan yang bisa diedit guru.",
    benefitsTitle: "Yang sudah disiapkan untuk guru",
    benefits: [
      {
        title: "Soal diambil dari materi guru",
        text: "Bahasannya sama dengan yang diajarkan di kelas.",
      },
      {
        title: "Kunci dan penjelasan ikut dibuat",
        text: "Bisa langsung dipakai saat membahas soal.",
      },
      {
        title: "Jumlah dan tingkat bisa diatur",
        text: "Termasuk jenis soal, durasi, dan nilai lulus.",
      },
    ],
    controlTitle: "Soal tidak sampai ke siswa sebelum guru setuju",
    control: [
      "Ubah kalimat soal, pilihan jawaban, kunci, dan penjelasan.",
      "Hapus soal yang tidak sesuai dengan kelas.",
      "Siswa baru bisa masuk setelah guru membagikan kuisnya.",
    ],
    faqs: [
      {
        question: "Apakah foto buku tulis tangan bisa dipakai?",
        answer:
          "Foto halaman buku cetak yang terang dan tegak memberi hasil paling baik. Tulisan tangan bisa salah terbaca, jadi sebaiknya pakai materi yang diketik.",
      },
      {
        question: "Berapa soal yang bisa dibuat sekaligus?",
        answer: "Paket Starter sampai 20 soal dalam satu kali pembuatan. Paket Pro sampai 30 soal.",
      },
      {
        question: "Bisakah pilihan ganda dan isian singkat dicampur?",
        answer: "Bisa di paket Pro. Di paket Starter, satu kuis memakai satu jenis soal.",
      },
    ],
    cta: {
      title: "Ada materi untuk ulangan besok? Buat soalnya hari ini.",
      text: "Membuat akun tidak dipungut biaya. Pilih paket saat Anda siap.",
    },
  },
  {
    slug: "soal-remedial",
    name: "Soal remedial",
    title: "Remedial untuk siswa",
    accent: "di bawah KKM",
    description:
      "Konfirmasi siswa yang ikut remedial, lalu buat soal baru dari semua topik kuis asal.",
    metaDescription:
      "Buat soal remedial dari kuis digital yang sudah selesai. Siswa di bawah KKM sudah ditandai, guru mengonfirmasi pesertanya dan memeriksa soalnya.",
    pro: true,
    benefitsTitle: "Remedial yang tepat sasaran",
    benefits: [
      {
        title: "Daftar peserta sudah tersusun",
        text: "Siswa di bawah KKM, yaitu nilai minimal untuk lulus, langsung ditandai.",
      },
      {
        title: "Mencakup semua topik kuis",
        text: "Soal baru disusun dari semua topik di kuis asal, tanpa unggah materi lagi.",
      },
      {
        title: "Nilai langsung terkumpul",
        text: "Dibagikan dan dinilai seperti kuis biasa.",
      },
    ],
    controlTitle: "Guru yang menentukan siapa ikut dan apa yang diuji",
    control: [
      "Tandai sendiri siswa yang perlu ikut, termasuk yang nilainya sudah lulus.",
      "Atur jumlah soal dan durasi sebelum soal dibuat.",
      "Ubah atau hapus soal remedial seperti pada kuis biasa.",
    ],
    faqs: [
      {
        question: "Apakah setiap siswa mendapat soal yang berbeda?",
        answer:
          "Tidak. Satu kuis remedial dibuat untuk kelompok siswa yang dipilih guru, dengan soal dari semua topik kuis asal.",
      },
      {
        question: "Paket apa yang bisa membuat soal remedial?",
        answer: "Paket Pro dan Enterprise. Di paket Starter, guru tetap bisa melihat siapa yang belum lulus.",
      },
      {
        question: "Kapan remedial bisa dibuat?",
        answer: "Setelah kuis diakhiri, karena Smartify perlu membaca nilai siswa terlebih dahulu.",
      },
    ],
    cta: {
      title: "Siapkan remedial langsung dari hasil kuis.",
      text: "Membuat akun tidak dipungut biaya. Paket Pro dipilih saat remedial dibutuhkan.",
    },
  },
  {
    slug: "analisis-nilai",
    name: "Analisis nilai",
    title: "Tahu topik mana",
    accent: "yang perlu diulang",
    description:
      "Nilai terkumpul begitu kuis selesai, lengkap dengan persentase benar di setiap topik.",
    metaDescription:
      "Rekap nilai otomatis dengan status lulus KKM, persentase benar per materi dan per soal, serta unduhan Excel dan Word untuk arsip guru.",
    benefitsTitle: "Tiga hal yang langsung terlihat",
    benefits: [
      {
        title: "Siapa yang sudah lulus",
        text: "Nilai setiap siswa langsung disandingkan dengan KKM.",
      },
      {
        title: "Materi yang paling sulit",
        text: "Persentase benar dikelompokkan per topik.",
      },
      {
        title: "Soal yang sering salah",
        text: "Lihat per nomor untuk tahu mana yang perlu dibahas.",
      },
    ],
    controlTitle: "Angkanya dari sistem, keputusannya dari guru",
    control: [
      "Tentukan sendiri KKM untuk setiap kuis.",
      "Lihat jawaban sampai ke nomor soal, bukan hanya nilai akhir.",
      "Baca saran tertulis tentang kondisi kelas, lalu pakai yang sesuai.",
    ],
    faqs: [
      {
        question: "Apa itu KKM?",
        answer:
          "KKM adalah kriteria ketuntasan minimal, yaitu nilai paling rendah agar siswa dianggap lulus. Guru mengisinya sendiri saat membuat kuis.",
      },
      {
        question: "Format apa saja yang bisa diunduh?",
        answer: "Rekap nilai bisa diunduh sebagai Excel (XLSX), CSV, dan Word (DOCX) di semua paket.",
      },
      {
        question: "Apakah analisis tersedia di paket Starter?",
        answer: "Ya. Rekap nilai, analisis per materi, dan analisis per soal ada di Starter dan Pro.",
      },
    ],
    cta: {
      title: "Koreksi selesai bersamaan dengan kuisnya.",
      text: "Coba dulu dengan satu ulangan pendek.",
    },
  },
  {
    slug: "penjelasan-siswa",
    name: "Penjelasan untuk siswa",
    title: "Siswa paham letak salahnya,",
    accent: "bukan hanya nilainya",
    description:
      "Setelah kuis diakhiri, siswa membuka tiap nomor dari HP dan membaca penjelasannya.",
    metaDescription:
      "Setelah kuis selesai, siswa melihat jawabannya, kunci, dan penjelasan tiap soal langsung dari HP, tanpa perlu membuat akun.",
    benefitsTitle: "Pembahasan yang bisa dibaca sendiri",
    benefits: [
      {
        title: "Penjelasan di setiap nomor",
        text: "Siswa membaca alasan di balik jawaban yang benar.",
      },
      {
        title: "Cukup dari HP",
        text: "Dibuka lewat HP, tanpa aplikasi dan tanpa akun.",
      },
      {
        title: "Nilai teman tidak terlihat",
        text: "Siswa hanya melihat hasilnya sendiri.",
      },
    ],
    controlTitle: "Penjelasannya sudah dibaca guru lebih dulu",
    control: [
      "Penjelasan bisa diedit saat guru memeriksa soal.",
      "Pembahasan tidak terbuka sebelum guru mengakhiri kuis.",
      "Siswa yang belum selesai tidak bisa melihat kunci dari temannya.",
    ],
    faqs: [
      {
        question: "Apakah siswa harus membuat akun?",
        answer: "Tidak. Siswa membuka tautan atau memindai kode QR, lalu mengisi nama.",
      },
      {
        question: "Apakah kunci jawaban bisa terlihat saat kuis berlangsung?",
        answer: "Kunci dan penjelasan baru dikirim ke HP siswa setelah guru mengakhiri kuis.",
      },
      {
        question: "Bisakah penjelasannya diubah guru?",
        answer: "Bisa. Buka soal saat pemeriksaan, lalu ubah bagian penjelasan sebelum kuis dibagikan.",
      },
    ],
    cta: {
      title: "Bagikan kuis pertama ke satu kelas.",
      text: "Siswa cukup membuka tautan, tanpa membuat akun.",
    },
  },
];

export function findFeaturePage(slug: string) {
  return featurePages.find((page) => page.slug === slug);
}
