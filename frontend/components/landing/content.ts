import { PAPER_CHECK_ENABLED } from "@/lib/paper/feature";

export type VisualKind = "upload" | "classroom" | "result";

export interface FeatureDetail {
  heading: string;
  text: string;
}

export interface Feature {
  slug: string;
  number: string;
  title: string;
  text: string;
  points: string[];
  visual: VisualKind;
  steps: string[];
  details: FeatureDetail[];
}

export const features: Feature[] = [
  {
    slug: "generate-soal",
    number: "01",
    title: "Materimu jadi soal, tinggal kamu periksa",
    text: "Tulis topik atau unggah PDF. Atur jumlah dan tingkat kesulitan, lalu edit setiap soal sebelum dibagikan.",
    points: ["Unggah PDF sampai 10 MB", "Pilihan ganda dan isian singkat", "Kunci jawaban bisa diubah"],
    visual: "upload",
    steps: [
      "Pilih sumber soal: tulis topik sendiri atau unggah PDF berukuran maksimal 10 MB.",
      "Atur jumlah soal, bentuk soal, dan tingkat kesulitan sesuai kelasmu.",
      "Periksa setiap soal. Ubah teks, pilihan jawaban, kunci, topik, atau penjelasannya.",
      "Setelah yakin, bagikan kuis ke siswa.",
    ],
    details: [
      {
        heading: "Kendali di tangan guru",
        text: "Tidak ada soal yang langsung dibagikan tanpa kamu periksa. Setiap soal bisa diedit sebelum kuis dimulai.",
      },
      {
        heading: "Penjelasan di setiap soal",
        text: "Soal dilengkapi penjelasan singkat, sehingga kamu bisa langsung memakainya saat pembahasan di kelas.",
      },
      {
        heading: "Kuota yang jelas",
        text: "Jumlah generate per 30 hari dan batas nomor soal per generate tampil di halaman paket, jadi kamu tahu kuotamu sebelum mulai.",
      },
    ],
  },
  {
    slug: "kuis-kelas",
    number: "02",
    title: "Satu tautan, seluruh kelas ikut",
    text: "Siswa cukup membuka tautan, mengisi nama, lalu bergabung. Progres setiap siswa terlihat saat kuis berjalan.",
    points: ["Tanpa akun untuk siswa", "Pantau progres secara langsung", "Pelanggaran pindah tab tercatat"],
    visual: "classroom",
    steps: [
      "Bagikan tautan atau QR code kuis ke kelas.",
      "Siswa membuka tautan, mengisi nama, lalu bergabung. Tidak perlu akun.",
      "Tunggu di ruang tunggu sampai siswa masuk, lalu mulai kuis.",
      "Pantau progres setiap siswa dan catatan pelanggaran selama kuis berjalan.",
      "Akhiri kuis. Kunci jawaban dan pembahasan dikirim setelah kuis diakhiri guru.",
    ],
    details: [
      {
        heading: "Tanpa akun untuk siswa",
        text: "Siswa cukup membuka tautan dan mengisi nama. Akun hanya diperlukan oleh guru.",
      },
      {
        heading: "Pelanggaran tercatat",
        text: "Setiap kali siswa berpindah tab atau jendela, catatannya terlihat oleh guru. Pada pelanggaran ketiga, kuis siswa tersebut otomatis dikumpulkan.",
      },
      {
        heading: "Kunci terbuka setelah selesai",
        text: "Kunci jawaban dan pembahasan baru dikirim setelah guru mengakhiri kuis, sehingga siswa yang belum selesai tidak ikut melihatnya.",
      },
    ],
  },
  {
    slug: "analisis-hasil",
    number: "03",
    title: "Hasil terbaca tanpa hitung manual",
    text: "Nilai terkumpul otomatis. Lihat siapa yang lulus KKM, soal mana yang sering keliru, dan siapa yang perlu remedial.",
    points: ["Rekap nilai dengan status KKM", "Analisis penguasaan per topik", "Rekap nilai bisa diunduh"],
    visual: "result",
    steps: [
      "Nilai setiap siswa terkumpul otomatis setelah kuis berakhir.",
      "Lihat rekap dengan status kelulusan terhadap KKM.",
      "Baca akurasi tiap soal untuk melihat bagian yang paling sering keliru.",
      "Lihat penguasaan per topik, lalu unduh rekap sebagai CSV, XLSX, atau DOCX.",
    ],
    details: [
      {
        heading: "Rekap nilai per siswa",
        text: "Nilai dan status KKM setiap siswa tersusun dalam satu tabel yang mudah dibaca.",
      },
      {
        heading: "Analisis per topik",
        text: "Penguasaan dikelompokkan per topik, sehingga kamu tahu materi mana yang perlu diulang.",
      },
      {
        heading: "Unduh untuk arsip",
        text: "Rekap bisa diunduh dalam format CSV, XLSX, dan DOCX untuk laporan atau arsip sekolah.",
      },
    ],
  },
];

export function findFeature(slug: string): Feature | undefined {
  return features.find((feature) => feature.slug === slug);
}

export const faqs = [
  {
    question: "Apakah siswa perlu membuat akun?",
    answer:
      "Tidak. Siswa cukup memindai QR code atau membuka tautan kuis, mengisi nama, lalu bergabung. Akun hanya dibutuhkan oleh guru.",
  },
  {
    question: "Materi seperti apa yang bisa dipakai untuk membuat soal?",
    answer:
      "Unggah file PDF berukuran maksimal 10 MB. Hasil terbaik didapat dari materi berbasis teks yang jelas, karena AI menyusun soal dari isi dokumen tersebut.",
  },
  {
    question: "Apakah soal dari AI bisa diedit?",
    answer:
      "Bisa. Setelah soal dibuat, kamu dapat memeriksa dan mengubah teks soal, pilihan jawaban, kunci jawaban, topik, dan penjelasan sebelum kuis dibagikan ke siswa.",
  },
  {
    question: "Apa perbedaan paket Starter dan Pro?",
    answer:
      "Starter (Rp 49.000 per 30 hari) memberi 15 generate soal dengan maksimal 20 nomor per generate, pilihan ganda dan isian singkat, serta AI Insight. Pro (Rp 149.000 per 30 hari) memberi 60 generate dengan maksimal 30 nomor, soal campuran, tingkat Sulit, remedial, dan kisi-kisi" + (PAPER_CHECK_ENABLED ? ", serta pemeriksa kertas." : "."),
  },
  {
    question: "Bagaimana Smartify mencegah kecurangan saat kuis?",
    answer:
      "Setiap kali siswa berpindah tab atau jendela, pelanggarannya dicatat dan terlihat oleh guru. Pada pelanggaran ketiga, kuis siswa tersebut otomatis dikumpulkan. Kunci jawaban dan pembahasan baru dikirim setelah guru mengakhiri kuis.",
  },
  {
    question: "Apa yang bisa saya lihat setelah kuis selesai?",
    answer:
      "Kamu mendapat rekap nilai tiap siswa, tingkat kelulusan terhadap KKM, analisis penguasaan per topik, dan akurasi kelas untuk setiap soal. Rekap nilai juga bisa diunduh.",
  },
  {
    question: "Bagaimana cara membayar paket?",
    answer:
      "Paket Starter dan Pro dibayar lewat QRIS melalui Mayar. Paket aktif setelah pembayaran berhasil, dan riwayat transaksinya tersimpan di halaman Billing.",
  },
];

export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] };

export interface Article {
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  body: ArticleBlock[];
}

export const articles: Article[] = [
  {
    slug: "soal-menguji-pemahaman",
    category: "Tips soal",
    title: "Membuat soal yang menguji pemahaman, bukan sekadar hafalan",
    excerpt:
      "Soal yang baik meminta siswa menjelaskan atau menerapkan konsep. Ini cara menyusunnya, termasuk untuk soal yang dibuat dari PDF.",
    body: [
      {
        type: "p",
        text: "Banyak kuis hanya meminta siswa mengingat definisi. Hasilnya bagus di atas kertas, tetapi belum tentu menunjukkan bahwa siswa paham. Soal yang lebih bermanfaat meminta siswa memakai konsep pada situasi yang sedikit berbeda dari contoh di buku.",
      },
      { type: "h2", text: "Tiga pola soal yang mudah diterapkan" },
      {
        type: "ul",
        items: [
          "Soal penerapan: berikan satu kasus, lalu minta siswa memilih rumus atau langkah yang tepat.",
          "Soal membandingkan: sajikan dua konsep yang mirip dan minta siswa menunjukkan bedanya.",
          "Soal kesalahan: tampilkan jawaban yang keliru, lalu minta siswa menemukan langkah yang salah.",
        ],
      },
      { type: "h2", text: "Periksa pengecoh pada pilihan ganda" },
      {
        type: "p",
        text: "Pengecoh yang baik masuk akal bagi siswa yang belum paham, tetapi jelas salah bagi siswa yang sudah paham. Jika semua pilihan terlihat mirip atau ada yang jelas tidak masuk akal, soal itu tidak banyak membantu.",
      },
      { type: "h2", text: "Gunakan PDF sebagai bahan, bukan sebagai jawaban" },
      {
        type: "p",
        text: "Saat soal dibuat dari PDF, pastikan materinya memuat konsep yang ingin kamu uji. Setelah soal terbentuk, baca ulang setiap soal dan ubah kalimat yang terlalu dekat dengan kutipan buku.",
      },
    ],
  },
  {
    slug: "hasil-kuis-pertemuan-berikutnya",
    category: "Penilaian",
    title: "Memakai hasil kuis untuk menentukan pembahasan berikutnya",
    excerpt:
      "Nilai rata-rata menyembunyikan banyak hal. Lihat soal yang paling sering keliru, lalu tentukan konsep yang perlu diulang.",
    body: [
      {
        type: "p",
        text: "Nilai rata-rata kelas memberi gambaran umum, tetapi tidak menunjukkan konsep mana yang belum dikuasai. Dua kelas dengan rata-rata yang sama bisa punya masalah yang sangat berbeda.",
      },
      { type: "h2", text: "Baca per soal, bukan hanya per siswa" },
      {
        type: "p",
        text: "Ketika banyak siswa salah pada soal yang sama, biasanya ada satu konsep yang perlu dibahas ulang di kelas. Ketika hanya beberapa siswa yang salah, pendekatan yang lebih personal biasanya lebih tepat.",
      },
      { type: "h2", text: "Susun pembahasan dari tiga pertanyaan" },
      {
        type: "ul",
        items: [
          "Konsep mana yang dijawab benar oleh sebagian besar kelas?",
          "Soal mana yang sering salah, dan apakah pilihan pengecohnya masuk akal?",
          "Siswa mana yang perlu latihan tambahan secara terpisah?",
        ],
      },
      { type: "h2", text: "Simpan catatan untuk pertemuan berikutnya" },
      {
        type: "p",
        text: "Tulis satu atau dua kalimat setelah membaca hasil. Catatan ini membantu kamu mengingat apa yang sudah dibahas, sehingga kuis berikutnya bisa melanjutkan alurnya.",
      },
    ],
  },
  {
    slug: "kuis-tanpa-akun-siswa",
    category: "Praktik kelas",
    title: "Kuis tanpa akun siswa: apa yang perlu diperhatikan",
    excerpt:
      "Siswa cukup membuka tautan dan mengisi nama. Agar kelas tetap tertib dan data siswa terjaga, ada beberapa hal yang perlu disepakati sejak awal.",
    body: [
      {
        type: "p",
        text: "Meminta siswa membuat akun untuk setiap kuis sering memakan waktu dan membuat kelas tertahan di tengah jalan. Kuis tanpa akun lebih cepat dimulai, tetapi guru perlu memastikan siswa tahu apa yang dikumpulkan dan untuk apa.",
      },
      { type: "h2", text: "Sepakati aturan sebelum kuis dimulai" },
      {
        type: "ul",
        items: [
          "Jelaskan bahwa nama dipakai untuk rekap nilai guru, bukan untuk keperluan lain.",
          "Minta siswa mengisi nama lengkap agar hasil mudah dicocokkan dengan daftar kelas.",
          "Tegaskan bahwa berpindah tab selama kuis akan tercatat.",
        ],
      },
      { type: "h2", text: "Bagikan tautan dengan hati-hati" },
      {
        type: "p",
        text: "Tautan kuis sebaiknya hanya dibagikan kepada kelas yang dimaksud, misalnya lewat grup kelas yang sudah dikenal. Setelah kuis selesai, simpan rekapnya di tempat yang aman dan hanya bagikan kepada pihak yang berhak melihatnya.",
      },
      { type: "h2", text: "Hormati waktu siswa" },
      {
        type: "p",
        text: "Kuis singkat yang dibuka dan ditutup tepat waktu lebih mudah diikuti daripada kuis panjang yang terus molor. Beri tahu siswa berapa lama waktu yang tersedia sebelum mulai.",
      },
    ],
  },
];

export function findArticle(slug: string): Article | undefined {
  return articles.find((article) => article.slug === slug);
}
