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
  stepsTitle: string;
  steps: TitledText[];
  controlTitle: string;
  control: string[];
  faqs: Faq[];
  cta: { title: string; accent: string; text: string };
}

export const featurePages: FeaturePage[] = [
  {
    slug: "buat-soal",
    name: "Buat soal",
    title: "Menulis 20 soal bisa makan satu malam.",
    accent: "Mulai dari draf yang sudah jadi.",
    description:
      "Unggah PDF materi atau foto halaman buku. Smartify menyusun soal, kunci jawaban, dan penjelasannya. Tugas guru tinggal memeriksa.",
    metaDescription:
      "Buat soal pilihan ganda dan isian singkat otomatis dari PDF atau foto halaman buku, lengkap dengan kunci jawaban dan penjelasan yang bisa diedit guru.",
    benefitsTitle: "Yang sudah disiapkan untukmu",
    benefits: [
      {
        title: "Soal diambil dari materimu",
        text: "Pertanyaan disusun dari isi file yang kamu unggah, jadi bahasannya sama dengan yang diajarkan di kelas.",
      },
      {
        title: "Kunci dan penjelasan ikut dibuat",
        text: "Setiap soal punya kunci jawaban dan penjelasan singkat yang bisa langsung dipakai saat pembahasan.",
      },
      {
        title: "Jumlah dan tingkat bisa diatur",
        text: "Tentukan jumlah soal, pilihan ganda atau isian singkat, tingkat kesulitan, waktu, dan nilai lulus.",
      },
    ],
    stepsTitle: "Dari file ke soal dalam tiga layar",
    steps: [
      { title: "Unggah materi", text: "Satu PDF sampai 10 MB, atau sampai 10 foto halaman buku." },
      { title: "Atur soalnya", text: "Pilih jenis, jumlah, tingkat kesulitan, dan waktu pengerjaan." },
      { title: "Periksa hasilnya", text: "Baca tiap soal, perbaiki yang perlu, hapus yang tidak cocok." },
    ],
    controlTitle: "Soal tidak sampai ke siswa sebelum kamu setuju",
    control: [
      "Ubah kalimat soal, pilihan jawaban, kunci, dan penjelasan.",
      "Hapus soal yang tidak sesuai dengan kelasmu.",
      "Siswa baru bisa masuk setelah kamu membagikan kuisnya.",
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
      title: "Punya PDF materi untuk besok?",
      accent: "Coba jadikan soal hari ini.",
      text: "Daftar akun guru tidak dipungut biaya. Paket dipilih saat kamu siap membuat soal.",
    },
  },
  {
    slug: "soal-remedial",
    name: "Soal remedial",
    title: "Remedial jangan cuma mengulang soal yang sama.",
    accent: "Latih bagian yang belum paham.",
    description:
      "Setelah kuis selesai, Smartify menunjukkan siapa yang belum lulus dan materi yang paling sering salah. Dari situ, soal baru dibuatkan.",
    metaDescription:
      "Buat soal remedial otomatis dari materi yang paling banyak salah dijawab siswa di bawah KKM. Guru memilih pesertanya dan memeriksa soalnya.",
    pro: true,
    benefitsTitle: "Remedial yang tepat sasaran",
    benefits: [
      {
        title: "Daftar peserta sudah tersusun",
        text: "Siswa dengan nilai di bawah KKM, yaitu nilai minimal untuk lulus, langsung ditandai.",
      },
      {
        title: "Fokus ke materi yang lemah",
        text: "Soal baru disusun dari materi yang paling banyak salah pada siswa yang kamu pilih.",
      },
      {
        title: "Nilai langsung terkumpul",
        text: "Kuis remedial dibagikan dan dinilai dengan cara yang sama seperti kuis pertama.",
      },
    ],
    stepsTitle: "Dari nilai merah ke soal baru",
    steps: [
      { title: "Buka kuis yang selesai", text: "Pilih kuis yang nilainya sudah terkumpul." },
      { title: "Pilih siswanya", text: "Yang di bawah KKM sudah ditandai. Tambah atau kurangi sesuai kebutuhan." },
      { title: "Periksa lalu bagikan", text: "Soal remedial bisa diedit dulu sebelum dikirim ke siswa." },
    ],
    controlTitle: "Kamu yang menentukan siapa ikut dan apa yang diuji",
    control: [
      "Tandai sendiri siswa yang perlu ikut, termasuk yang nilainya sudah lulus.",
      "Lihat materi yang sering salah sebelum soal dibuat.",
      "Edit atau hapus soal remedial seperti kuis biasa.",
    ],
    faqs: [
      {
        question: "Apakah setiap siswa mendapat soal yang berbeda?",
        answer:
          "Tidak. Satu kuis remedial dibuat untuk kelompok siswa yang kamu pilih, dengan soal dari materi yang paling lemah di kelompok itu.",
      },
      {
        question: "Paket apa yang bisa membuat soal remedial?",
        answer: "Paket Pro dan Enterprise. Di paket Starter, kamu tetap bisa melihat siapa yang belum lulus.",
      },
      {
        question: "Kapan remedial bisa dibuat?",
        answer: "Setelah kuis diakhiri, karena Smartify perlu membaca jawaban siswa lebih dulu.",
      },
    ],
    cta: {
      title: "Ada siswa yang belum lulus?",
      accent: "Siapkan remedialnya dari hasil kuis.",
      text: "Lihat dulu contoh soal dan penjelasannya, atau langsung buat akun guru.",
    },
  },
  {
    slug: "analisis-nilai",
    name: "Analisis nilai",
    title: "Nilai sudah ada, tapi bagian mana yang sulit?",
    accent: "Lihat jawabannya per materi.",
    description:
      "Begitu kuis selesai, nilai semua siswa terkumpul. Kamu langsung tahu siapa yang lulus, siapa yang belum, dan materi mana yang perlu dibahas lagi.",
    metaDescription:
      "Rekap nilai otomatis dengan status lulus KKM, persentase benar per materi dan per soal, serta unduhan Excel dan Word untuk arsip guru.",
    benefitsTitle: "Tiga hal yang langsung terlihat",
    benefits: [
      {
        title: "Siapa yang sudah lulus",
        text: "Nilai setiap siswa disandingkan dengan KKM, jadi tidak perlu menghitung satu per satu.",
      },
      {
        title: "Materi yang paling sulit",
        text: "Persentase jawaban benar dikelompokkan per materi. Yang paling rendah mudah ditemukan.",
      },
      {
        title: "Soal yang sering salah",
        text: "Lihat per nomor, lalu putuskan: materinya perlu diulang atau kalimat soalnya membingungkan.",
      },
    ],
    stepsTitle: "Dari kuis selesai ke rencana mengajar",
    steps: [
      { title: "Akhiri kuis", text: "Jawaban siswa dinilai otomatis dan nilainya terkumpul." },
      { title: "Baca ringkasannya", text: "Lihat rata-rata, jumlah yang lulus, dan materi paling sulit." },
      { title: "Unduh untuk arsip", text: "Simpan rekap sebagai Excel, CSV, atau Word." },
    ],
    controlTitle: "Angkanya dari sistem, keputusannya dari kamu",
    control: [
      "Tentukan sendiri KKM untuk setiap kuis.",
      "Lihat jawaban sampai ke nomor soal, bukan hanya nilai akhir.",
      "Baca saran tertulis tentang kondisi kelas, lalu pakai yang sesuai.",
    ],
    faqs: [
      {
        question: "Apa itu KKM?",
        answer:
          "KKM adalah kriteria ketuntasan minimal, yaitu nilai paling rendah agar siswa dianggap lulus. Kamu mengisinya sendiri saat membuat kuis.",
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
      accent: "Sisanya untuk menyiapkan kelas.",
      text: "Buat akun guru, lalu coba dengan satu ulangan pendek.",
    },
  },
  {
    slug: "penjelasan-siswa",
    name: "Penjelasan untuk siswa",
    title: "Siswa sering hanya melihat angka.",
    accent: "Tunjukkan juga letak salahnya.",
    description:
      "Setelah kuis diakhiri guru, siswa bisa membuka setiap nomor: jawabannya, kunci yang benar, dan penjelasan singkat dari materi yang sama.",
    metaDescription:
      "Setelah kuis selesai, siswa melihat jawabannya, kunci, dan penjelasan tiap soal langsung dari HP, tanpa perlu membuat akun.",
    benefitsTitle: "Pembahasan yang bisa dibaca sendiri",
    benefits: [
      {
        title: "Penjelasan di setiap nomor",
        text: "Siswa membaca alasan di balik jawaban yang benar, bukan hanya tanda salah.",
      },
      {
        title: "Cukup dari HP",
        text: "Halaman hasil terbuka di browser. Siswa tidak perlu memasang aplikasi atau membuat akun.",
      },
      {
        title: "Nilai teman tidak terlihat",
        text: "Siswa hanya melihat hasilnya sendiri, jadi yang nilainya rendah tidak perlu malu.",
      },
    ],
    stepsTitle: "Kapan siswa bisa membacanya",
    steps: [
      { title: "Siswa mengumpulkan", text: "Jawaban tersimpan. Kunci belum ditampilkan." },
      { title: "Guru mengakhiri kuis", text: "Nilai dan pembahasan baru dibuka setelah kuis ditutup." },
      { title: "Siswa membaca", text: "Setiap nomor menampilkan jawaban siswa, kunci, dan penjelasan." },
    ],
    controlTitle: "Penjelasannya sudah kamu baca lebih dulu",
    control: [
      "Penjelasan bisa diedit saat kamu memeriksa soal.",
      "Pembahasan tidak terbuka sebelum kuis kamu akhiri.",
      "Siswa yang belum selesai tidak bisa melihat kunci dari temannya.",
    ],
    faqs: [
      {
        question: "Apakah siswa harus membuat akun?",
        answer: "Tidak. Siswa membuka tautan atau memindai kode QR, lalu mengisi nama.",
      },
      {
        question: "Apakah kunci jawaban bisa bocor saat kuis berlangsung?",
        answer: "Kunci dan penjelasan baru dikirim ke HP siswa setelah guru mengakhiri kuis.",
      },
      {
        question: "Bisakah penjelasannya saya ubah?",
        answer: "Bisa. Buka soal saat pemeriksaan, lalu ubah bagian penjelasan sebelum kuis dibagikan.",
      },
    ],
    cta: {
      title: "Biar siswa tahu salahnya di mana,",
      accent: "bukan cuma berapa nilainya.",
      text: "Coba jadi siswa di halaman contoh, lalu baca penjelasannya.",
    },
  },
];

export function findFeaturePage(slug: string) {
  return featurePages.find((page) => page.slug === slug);
}
