export interface TutorialStep {
  title: string;
  text: string;
}

export interface TutorialTopic {
  id: string;
  title: string;
  summary: string;
  youtubeId: string | null;
  steps: TutorialStep[];
  notes: string[];
}

export const TUTORIAL_TOPICS: TutorialTopic[] = [
  {
    id: "buat-kuis",
    title: "Buat kuis",
    summary: "Dari materi ajar sampai kuis yang siap dibagikan.",
    youtubeId: null,
    steps: [
      { title: "Buka Buat kuis", text: "Pilih Buat kuis di menu samping, lalu unggah materi: satu PDF sampai 10 MB, atau sampai 10 foto halaman buku." },
      { title: "Potong dan putar foto", text: "Kalau memakai foto, potong bagian yang perlu dan putar bila posisinya miring sebelum foto ditambahkan." },
      { title: "Atur soalnya", text: "Tentukan jenis soal, jumlah, tingkat kesulitan, durasi, dan KKM (nilai minimal agar siswa dinyatakan lulus)." },
      { title: "Periksa satu per satu", text: "Soal dari AI bisa saja keliru. Perbaiki atau hapus soal yang tidak cocok sebelum kuis dibagikan." },
    ],
    notes: ["Jumlah soal per kuis mengikuti batas paket yang dipakai.", "File materi tidak disimpan. Yang tersimpan hanya soal dan gambar yang guru pilih."],
  },
  {
    id: "bagikan-pantau",
    title: "Bagikan dan pantau kuis",
    summary: "Membuka kuis di kelas, memantau siswa, dan membaca nilai.",
    youtubeId: null,
    steps: [
      { title: "Buka kuis dari Kuis saya", text: "Pilih kuis yang sudah dibuat, lalu buka ruang tunggu." },
      { title: "Bagikan tautan atau kode QR", text: "Kirim tautan ke grup kelas, atau tampilkan kode QR di layar. Siswa tidak perlu akun, cukup mengisi nama." },
      { title: "Mulai kuis", text: "Setelah siswa terkumpul di ruang tunggu, mulai kuis. Guru bisa memantau pengerjaan lewat Pantau kelas." },
      { title: "Akhiri dan baca hasil", text: "Setelah kuis diakhiri, nilai terkumpul di halaman hasil dan siswa bisa membaca pembahasan." },
    ],
    notes: ["Siswa masuk dengan mengetik nama, jadi pastikan nama yang diisi sesuai daftar kelas."],
  },
  {
    id: "kisi-kisi",
    title: "Kisi-kisi",
    summary: "Tabel kisi-kisi dari soal kuis, siap diunduh dalam Word.",
    youtubeId: null,
    steps: [
      { title: "Buat sebelum kuis dimulai", text: "Buka Kisi-kisi di menu samping, lalu pilih kuis yang belum dimulai." },
      { title: "Tekan Buat kisi-kisi", text: "Tabel disusun otomatis: nomor soal, topik, indikator soal, level kognitif C1 sampai C6, dan bentuk soal." },
      { title: "Periksa tabelnya", text: "Lihat pratinjau tabel untuk memastikan indikatornya sesuai dengan soal." },
      { title: "Unduh Word", text: "Unduh file Word, lalu sesuaikan atau cetak sesuai kebutuhan sekolah." },
    ],
    notes: [
      "Kisi-kisi tidak bisa dibuat lagi setelah kuis dimulai.",
      "Membuat kisi-kisi memakai 1 kuota generate. Kalau soalnya tidak berubah, kisi-kisi yang tersimpan dipakai lagi tanpa kuota.",
      "Fitur ini tersedia di paket Pro.",
    ],
  },
  {
    id: "remedial",
    title: "Remedial",
    summary: "Kuis remedial dari kuis digital yang sudah selesai.",
    youtubeId: null,
    steps: [
      { title: "Pilih kuis", text: "Buka Remedial di menu samping. Daftar menampilkan KKM dan jumlah siswa yang nilainya di bawah KKM." },
      { title: "Konfirmasi siswa", text: "Siswa di bawah KKM sudah tercentang. Pastikan daftarnya benar, ubah bila perlu, lalu lanjut." },
      { title: "Atur soal", text: "Isi jumlah soal dan durasi. Soal baru disusun dari semua topik di kuis asal, jadi tidak perlu mengunggah materi lagi." },
      { title: "Bagikan dan awasi", text: "Bagikan kuis remedial seperti kuis biasa, dan awasi kelas saat pengerjaan." },
    ],
    notes: [
      "Siswa masuk dengan mengetik nama, jadi sistem belum bisa memastikan orangnya sama. Pengawasan guru tetap diperlukan.",
      "Saat ini remedial hanya untuk kuis digital.",
      "Fitur ini tersedia di paket Pro.",
    ],
  },
  {
    id: "paket-tagihan",
    title: "Paket dan tagihan",
    summary: "Melihat kuota, masa berlaku paket, dan riwayat pembayaran.",
    youtubeId: null,
    steps: [
      { title: "Buka Paket dan tagihan", text: "Menu ini ada di bagian Akun pada menu samping." },
      { title: "Cek kuota dan masa berlaku", text: "Lihat sisa kuota generate dan sampai kapan paket berlaku." },
      { title: "Pilih atau perpanjang paket", text: "Pilih paket yang sesuai, lalu selesaikan pembayaran di halaman pembayaran." },
      { title: "Lihat riwayat", text: "Riwayat pembayaran tersimpan di halaman yang sama." },
    ],
    notes: ["Kendala pembayaran bisa langsung ditanyakan lewat tombol WhatsApp di halaman ini."],
  },
];
