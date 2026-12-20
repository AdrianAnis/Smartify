# Changelog

## Unreleased

### Soal bergambar dan hemat token

- Kuis dari PDF bisa berisi soal bergambar. Maksimal 5 gambar terbesar di 30 halaman pertama diambil, dikecilkan ke 768px, lalu dibaca AI. AI hanya boleh memilih gambar yang ada di dokumen.
- Gambar tampil di halaman guru, halaman siswa, hasil, dan naskah Word. Kuis remedial memakai ulang gambar dari kuis asal.
- Migrasi `0010_question_images.sql`: kolom `soal.gambar_url` dan bucket publik `gambar-soal`.
- Kisi-kisi untuk soal dan jumlah indikator yang sama diambil dari database, tanpa memanggil AI dan tanpa memotong kuota.
- Analisis kelas (AI Insight) memakai DeepSeek. Gemini, paket `@google/genai`, serta env `API_GEMINI_QUIZ` dan `GEMINI_MODEL` dihapus.

### Paket mingguan

- Starter dan Pro bisa dibeli bulanan (30 hari, pilihan utama) atau mingguan (7 hari). Harga: Starter Rp 49.000 atau Rp 15.000, Pro Rp 149.000 atau Rp 45.000. Kuota generate, chatbot, dan pemeriksaan kertas dihitung per periode aktif.
- Biaya layanan 1% dibulatkan, dihitung server dari kode paket (`starter_monthly`, `starter_weekly`, `pro_monthly`, `pro_weekly`) dan ditampilkan sebagai "Biaya layanan". Klien hanya mengirim `plan_code`. Kartu paket bulanan menampilkan "setara Rp 11.400 per minggu" (Starter) dan "Rp 34.800 per minggu" (Pro).
- Tabel baru `subscription_periods` menjadi sumber status paket dan kuota (migrasi `0008_subscription_periods.sql`). Kolom `users.subscription_status`, `expired_at`, dan `period_started_at` tetap sebagai cache. Pengguna dengan paket aktif diberi satu periode bulanan sesuai paketnya.
- Aturan beli di satu fungsi (`PurchaseWindow`): tanpa paket aktif mulai sekarang, paket setara atau lebih rendah menyambung setelah periode terakhir, naik paket (Starter ke Pro) berlaku langsung dan sisa masa paket lama hangus.
- Aktivasi atomik lewat fungsi database `apply_subscription_purchase`, durasi dari `plan_code` (bukan dari nominal), nominal berbeda masuk status review tanpa periode. Pembuatan transaksi dibatasi 5 per pengguna per 10 menit. Endpoint baru `GET /api/payment/preview`.
- Halaman Paket dengan kartu Starter, Pro, dan Enterprise; checkout 3 layar (konfirmasi, QRIS dengan hitung mundur, berhasil dengan unduh invoice). Beranda dan halaman Paket menampilkan jenis paket, tanggal berakhir, sisa kuota per fitur, dan paket berikutnya.
- Pengingat perpanjangan lewat email: paket mingguan 1 hari sebelum berakhir, bulanan 3 hari sebelum, sekali per periode (tabel `subscription_reminders`), dijalankan tiap jam oleh backend. Paket mingguan juga mendapat pengingat di daftar "Perlu perhatian".
- Invoice memakai nama, jenis, dan periode paket yang sebenarnya.
- Fungsi SQL `activate_enterprise(user_id, ends_at)` untuk mengaktifkan Enterprise oleh admin.

### Dashboard v2, tahap 4 (sebagian)

- Invoice PDF untuk pembayaran yang sudah lunas: logo, nomor invoice, tanggal, nama dan email guru, paket, periode, harga, biaya layanan (jika ada), total, status LUNAS, dan metode QRIS. Diunduh dari halaman Tagihan lewat endpoint `GET /api/payment/transactions/{id}/invoice` yang memeriksa kepemilikan. Invoice dibuat saat diminta, tidak disimpan.
- Data penerbit invoice dari env `COMPANY_NAME` (bawaan "SMARTIFY EDUCATION") dan `COMPANY_ADDRESS` (opsional).
- Rate limit auth gagal tertutup: jika penyimpanan limit error, request ditolak. Login 20 per IP dan 5 per email per 15 menit, registrasi 3 per IP dan 3 per email per jam. IP hanya dari header `cf-connecting-ip`.
- Belum dikerjakan: QRIS di domain Smartify (menunggu konfirmasi Mayar), Turnstile (butuh key Cloudflare).

### Dashboard v2, tahap 3

- Tombol "Asisten" melayang di kanan bawah semua halaman guru. Di desktop membuka panel kanan 400px tanpa menutupi halaman, di HP membuka sheet hampir layar penuh.
- Asisten tahu kuis yang sedang dibuka (detail kuis, kisi-kisi, remedial, pemeriksaan kertas) dan menampilkan pertanyaan contoh yang bisa diklik.
- Tool asisten dibatasi daftar tetap: cari kuis, baca soal, baca hasil ringkas, buka halaman, usulkan kisi-kisi, dan usulkan remedial. Kepemilikan kuis dicek di server untuk setiap tool.
- Kisi-kisi dan remedial dari asisten muncul sebagai kartu konfirmasi dengan tombol Lanjutkan dan Batal. Usulan kedaluwarsa setelah 24 jam.
- Riwayat percakapan disimpan per guru dan bisa dihapus. Pesan maksimal 2.000 karakter. Kuota 300 pesan per periode untuk Pro dicatat terpisah dari riwayat, jadi tidak kembali saat riwayat dihapus.
- Setiap pemanggilan tool dan konfirmasi dicatat di log audit tanpa isi dokumen.
- Paket Starter melihat penjelasan fitur dan tombol "Lihat paket Pro" di panel.
- Logika buat kisi-kisi dan remedial dipindah ke fungsi bersama yang dipakai halaman fitur dan asisten.

### Dashboard v2, tahap 2

- Menu Fitur Pro aktif: Kisi-kisi, Remedial, dan Pemeriksaan kertas. Paket Starter melihat penjelasan fitur dan tautan ke paket Pro.
- Kisi-kisi: pilih kuis, atur bentuk tabel (per nomor soal atau per indikator) dan jumlah indikator, lalu pratinjau dan unduh Word atau Excel. Riwayat kisi-kisi bisa diunduh ulang tanpa kuota.
- Remedial: pilih kuis yang sudah selesai, siswa di bawah KKM tercentang otomatis beserta topik yang sering salah, atur jumlah soal dan tingkat kesulitan, lalu soal remedial dibuat sebagai kuis baru yang terhubung ke kuis asal.
- Hanya siswa di daftar remedial yang bisa bergabung ke kuis remedial. Guru bisa menambah siswa dari kuis asal di detail kuis atau ruang tunggu sebelum kuis dimulai.
- Pemeriksaan kertas: pilih soal dan daftar siswa (ketik atau impor Excel), foto lembar jawaban dari HP, Smartify membaca dengan Google Cloud Vision dan menilai per nomor, guru meninjau dan mengubah status, lalu menyimpan nilai ke hasil kuis. Persetujuan pemrosesan foto wajib dicentang.
- Foto lembar jawaban dihapus 7 hari setelah hasil disimpan, atau langsung jika guru memilih. Endpoint cron `GET /api/cron/hapus-foto-kertas` (header `Authorization: Bearer CRON_SECRET`) menghapus foto yang sudah lewat waktu.
- Detail kuis menampilkan kartu Periksa kertas, Buat kisi-kisi, dan Buat remedial (jika ada siswa di bawah KKM), maksimal 4 kartu.
- Beranda "Perlu perhatian" menampilkan kuis kertas yang belum diperiksa, pemeriksaan yang sedang berjalan atau siap ditinjau, dan kuis selesai yang butuh remedial.
- Rate limit baru untuk fitur AI, unggah lembar, dan proses pemeriksaan.
- Env baru: `GOOGLE_CLOUD_VISION_API_KEY` (batasi key hanya untuk Vision API) dan `CRON_SECRET`.

### Dashboard v2, tahap 1

- Beranda baru di `/dashboard`: buat kuis, ringkasan paket, daftar "Perlu perhatian", kartu Buka Pro untuk paket Starter, dan kuis terbaru.
- Kuis saya pindah ke `/dashboard/kuis`, dengan status Draf, Siap dimulai, Sedang berjalan, Selesai dan kolom jenis (Digital atau Kertas).
- Buat kuis menjadi wizard 3 langkah. Langkah ketiga memilih cara menjawab: di HP atau laptop, atau di kertas. Setelah selesai, guru diarahkan ke detail kuis.
- Detail kuis memakai kartu aksi sesuai status dan cara menjawab, plus tab Soal, Hasil, dan Pengaturan. Hapus kuis pindah ke tab Pengaturan.
- Sidebar baru (Beranda, Kuis saya, Buat kuis, fitur Pro yang segera hadir, Paket dan tagihan, Pengaturan).
- Navigasi HP memakai bottom nav dengan sheet "Lainnya".
- Halaman Pengaturan berisi profil guru yang bisa diubah: nama, asal sekolah, mata pelajaran, dan lama mengajar.
- Sidebar desktop bisa ditutup lagi (tombol di kiri navbar). Nama, email, dan tombol Keluar (merah) pindah ke menu akun di kanan navbar.
- Tombol minimal 48px dan teks antarmuka minimal 16px.

### Database

- Migrasi `0007_asisten_ai.sql`: tabel `pesan_asisten`, `pemakaian_asisten`, `aksi_asisten`, `log_audit_asisten`, dan RPC `reserve_asisten_pesan`. Semua tabel baru memakai RLS.
- Migrasi `0006_kisi_remedial_kertas.sql`: kolom `kuis.parent_kuis_id`, tabel `remedial_peserta`, `kisi_kisi`, `pemeriksaan_kertas`, `lembar_jawaban`, `lembar_nomor`, `persetujuan_pemrosesan`, RPC `reserve_paper_sheets`, dan bucket privat `lembar-jawaban`. Semua tabel baru memakai RLS.
- Migrasi `0005_users_profil_guru.sql`: kolom `users.sekolah`, `users.mata_pelajaran`, `users.lama_mengajar_tahun` (0 sampai 60). Endpoint Go baru `GET` dan `PATCH /api/user/profile`.

- Migrasi `0004_kuis_mode_jawaban.sql`: kolom `kuis.mode_jawaban` (`digital` atau `kertas`, default `digital`).
- `/api/dashboard` (Go) mengembalikan `mode_jawaban`. Sebelum migrasi diterapkan, endpoint tetap jalan dan menganggap semua kuis `digital`.
