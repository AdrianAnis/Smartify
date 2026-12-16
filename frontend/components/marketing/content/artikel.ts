export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] };

interface ArticleImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface Article {
  slug: string;
  category: string;
  title: string;
  published: string;
  image: ArticleImage;
  excerpt: string;
  body: ArticleBlock[];
}

const IMAGES = {
  questions: { src: "/mockups/periksa-soal.webp", alt: "Soal tentang rantai makanan dengan kunci dan penjelasannya", width: 960, height: 980 },
  analysis: { src: "/mockups/analisis-nilai.webp", alt: "Persentase jawaban benar di lima materi, paling rendah rantai makanan", width: 960, height: 840 },
  student: { src: "/mockups/soal-siswa.webp", alt: "Siswa mengerjakan soal nomor 7 dari 20 di HP", width: 640, height: 1248 },
  remedial: { src: "/mockups/remedial.webp", alt: "Daftar siswa di bawah KKM beserta materi yang sering salah", width: 960, height: 800 },
  scores: { src: "/mockups/tabel-nilai.webp", alt: "Tabel nilai siswa dengan status lulus atau remedial", width: 960, height: 728 },
} satisfies Record<string, ArticleImage>;

export const ARTICLE_AUTHOR = "Tim Smartify";

const WORDS_PER_MINUTE = 200;

export const articles: Article[] = [
  {
    slug: "menyusun-soal-hots",
    category: "Tips soal",
    title: "Menyusun soal HOTS tanpa membuat siswa bingung",
    published: "2026-12-16",
    image: IMAGES.questions,
    excerpt: "Soal HOTS bukan soal yang rumit. Kuncinya ada pada situasi baru dan pertanyaan yang meminta alasan.",
    body: [
      {
        type: "p",
        text: "HOTS adalah singkatan dari higher order thinking skills, yaitu kemampuan berpikir yang lebih dari sekadar mengingat. Siswa diminta menguraikan, menilai, atau membuat sesuatu dari yang sudah dipelajari. Kalimat soalnya tetap boleh sederhana.",
      },
      { type: "h2", text: "Sulit belum tentu HOTS" },
      {
        type: "p",
        text: "Soal perkalian dengan angka enam digit memang sulit, tetapi siswa hanya mengulang cara yang sama. Sebaliknya, pertanyaan pendek seperti \"mengapa es batu mengapung di air?\" meminta siswa menghubungkan beberapa konsep sekaligus.",
      },
      { type: "h2", text: "Mulai dari situasi yang dekat" },
      {
        type: "p",
        text: "Pilih kejadian yang dikenal siswa: antrean kantin, sawah di belakang sekolah, atau harga cabai di pasar. Situasi yang dikenal membuat siswa berpikir tentang konsepnya, bukan tentang arti ceritanya.",
      },
      { type: "h2", text: "Ubah satu soal hafalan" },
      {
        type: "ul",
        items: [
          "Hafalan: \"Apa yang dimaksud dengan produsen dalam rantai makanan?\"",
          "Penerapan: \"Di kolam ini ada lumut, ikan kecil, dan bangau. Mana yang berperan sebagai produsen?\"",
          "Analisis: \"Jika semua lumut di kolam mati, apa yang terjadi pada bangau? Pilih alasan yang paling tepat.\"",
        ],
      },
      { type: "h2", text: "Cek sebelum dibagikan" },
      {
        type: "ul",
        items: [
          "Apakah semua informasi yang dibutuhkan sudah ada di soal?",
          "Apakah hanya ada satu jawaban yang paling tepat?",
          "Apakah siswa yang menghafal tanpa paham masih bisa menjawab? Kalau ya, ubah situasinya.",
        ],
      },
      {
        type: "p",
        text: "Tidak semua soal harus HOTS. Sisakan beberapa soal dasar supaya kamu tahu apakah siswa kesulitan di konsep awal atau di penerapannya.",
      },
    ],
  },
  {
    slug: "remedial-yang-efektif",
    category: "Remedial",
    title: "Remedial yang efektif: bahas dulu, baru uji lagi",
    published: "2026-12-16",
    image: IMAGES.remedial,
    excerpt: "Mengulang soal yang sama sering hanya menguji ingatan. Ini urutan remedial yang membantu siswa benar-benar paham.",
    body: [
      {
        type: "p",
        text: "Remedial sering menjadi formalitas: soal yang sama dibagikan lagi, nilainya naik, lalu selesai. Padahal nilai yang naik bisa berarti siswa hafal jawabannya, bukan paham materinya.",
      },
      { type: "h2", text: "Cari dulu bagian yang belum paham" },
      {
        type: "p",
        text: "Dua siswa dengan nilai 60 bisa punya masalah yang berbeda. Lihat nomor yang salah, lalu kelompokkan menurut materinya. Biasanya hanya satu atau dua materi yang perlu diulang.",
      },
      { type: "h2", text: "Jelaskan dengan cara lain" },
      {
        type: "p",
        text: "Kalau penjelasan pertama belum masuk, mengulang kalimat yang sama jarang membantu. Coba pakai gambar, benda nyata, atau minta siswa yang sudah paham menjelaskan dengan bahasanya sendiri.",
      },
      { type: "h2", text: "Uji dengan soal baru" },
      {
        type: "ul",
        items: [
          "Pakai konsep yang sama dengan angka atau cerita yang berbeda.",
          "Cukup 5 sampai 10 soal pada materi yang lemah saja.",
          "Mulai dari satu soal mudah supaya siswa percaya diri.",
        ],
      },
      { type: "h2", text: "Catat siapa yang masih kesulitan" },
      {
        type: "p",
        text: "Kalau setelah remedial seorang siswa masih salah di materi yang sama, ia mungkin perlu dibantu dari materi sebelumnya. Catatan singkat per siswa memudahkan obrolan dengan wali kelas atau orang tua.",
      },
    ],
  },
  {
    slug: "membaca-analisis-butir-soal",
    category: "Penilaian",
    title: "Membaca analisis butir soal tanpa rumus rumit",
    published: "2026-12-16",
    image: IMAGES.scores,
    excerpt: "Cukup hitung berapa persen siswa yang menjawab benar di tiap nomor. Dari situ, banyak yang bisa dibaca.",
    body: [
      {
        type: "p",
        text: "Analisis butir soal artinya melihat hasil per nomor, bukan per siswa. Tujuannya dua: mengetahui materi yang belum dikuasai kelas, dan menemukan soal yang perlu diperbaiki.",
      },
      { type: "h2", text: "Hitung persentase benarnya" },
      {
        type: "p",
        text: "Bagi jumlah siswa yang benar dengan jumlah seluruh siswa. Jika 24 dari 32 siswa benar, berarti 75%. Semakin tinggi angkanya, semakin mudah soal itu bagi kelasmu.",
      },
      { type: "h2", text: "Arti angkanya" },
      {
        type: "ul",
        items: [
          "Di atas 70%: soal tergolong mudah, sebagian besar siswa menguasai materinya.",
          "Antara 30% dan 70%: soal sedang, cukup baik untuk membedakan yang sudah dan belum paham.",
          "Di bawah 30%: soal sulit. Cek dulu soalnya sebelum menyimpulkan siswanya.",
        ],
      },
      { type: "h2", text: "Kalau banyak yang salah, periksa soalnya dulu" },
      {
        type: "ul",
        items: [
          "Apakah kuncinya sudah benar?",
          "Apakah ada dua pilihan yang sama-sama masuk akal?",
          "Apakah siswa pandai juga salah? Kalau ya, kalimat soalnya mungkin membingungkan.",
        ],
      },
      { type: "h2", text: "Tentukan satu tindak lanjut" },
      {
        type: "p",
        text: "Pilih satu materi dengan hasil paling rendah dan bahas 10 menit di awal pertemuan berikutnya. Satu perbaikan yang benar-benar dilakukan lebih berguna daripada daftar panjang yang tidak sempat dikerjakan.",
      },
    ],
  },
  {
    slug: "soal-menguji-pemahaman",
    category: "Tips soal",
    title: "Membuat soal yang menguji pemahaman, bukan sekadar hafalan",
    published: "2026-12-10",
    image: IMAGES.questions,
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
    published: "2026-12-10",
    image: IMAGES.analysis,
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
    published: "2026-12-10",
    image: IMAGES.student,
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

export function findArticle(slug: string) {
  return articles.find((article) => article.slug === slug);
}

export function readingMinutes(article: Article) {
  const text = article.body.map((block) => (block.type === "ul" ? block.items.join(" ") : block.text)).join(" ");
  return Math.max(1, Math.round(text.split(/\s+/).length / WORDS_PER_MINUTE));
}

export function headingId(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function formatArticleDate(date: string) {
  return new Date(date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
}
