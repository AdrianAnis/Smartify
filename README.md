<div align="center">

<img src="frontend/public/logo_smartify.svg" alt="Smartify" width="360">

<h1>Soal tersusun otomatis. Kelas berjalan lebih cerdas.</h1>

<p>
  Platform pembuat kuis berbasis AI untuk guru dan siswa di Indonesia.<br>
  Buat soal dari PDF atau foto halaman buku, jalankan kuis di kelas lewat QR code,<br>
  lalu baca hasil belajar siswa tanpa menghitung manual.
</p>

<p>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/NEXT.JS-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white&labelColor=555555" alt="Next.js 16"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/REACT-19-087EA4?style=for-the-badge&logo=react&logoColor=white&labelColor=555555" alt="React 19"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/-TYPESCRIPT-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/TAILWIND-V4-0EA5E9?style=for-the-badge&logo=tailwindcss&logoColor=white&labelColor=555555" alt="Tailwind CSS v4"></a>
  <a href="https://go.dev"><img src="https://img.shields.io/badge/-GO%20FIBER-00ADD8?style=for-the-badge&logo=go&logoColor=white" alt="Go Fiber"></a>
  <a href="https://supabase.com"><img src="https://img.shields.io/badge/-SUPABASE-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase"></a>
  <a href="https://www.deepseek.com"><img src="https://img.shields.io/badge/DEEPSEEK-CHAT-4D6BFE?style=for-the-badge&logoColor=white&labelColor=555555" alt="DeepSeek"></a>
</p>

<p>
  <a href="https://smartifyedu.vercel.app"><b>Live Demo</b></a> ·
  <a href="#fitur">Fitur</a> ·
  <a href="#cara-kerja">Cara Kerja</a> ·
  <a href="#paket">Paket</a> ·
  <a href="#arsitektur">Arsitektur</a> ·
  <a href="#memulai">Memulai</a> ·
  <a href="#struktur-proyek">Struktur Proyek</a>
</p>

<a href=".github/images/landing-full.png"><img src=".github/images/landing-hero.png" alt="Landing page Smartify" width="100%"></a>

</div>

Masalah yang Diselesaikan
-------------------------

Menyusun soal, membagikannya, lalu menghitung nilai satu per satu memakan waktu yang seharusnya dipakai untuk mengajar. Guru juga sering baru tahu konsep mana yang belum dipahami siswa setelah ulangan selesai, ketika waktu untuk mengulang sudah terbatas.

Smartify memangkas tiga pekerjaan itu:

- **Menyusun soal:** dari PDF atau foto halaman buku menjadi soal lengkap dengan kunci dan penjelasan.
- **Menjalankan kuis:** siswa bergabung lewat QR code tanpa membuat akun, atau lewat kelas dengan akun siswa. Guru memantau progres langsung.
- **Membaca hasil:** nilai, peringkat, dan analisis topik terkumpul otomatis.

Fitur
-----

**Untuk guru**

| Fitur | Isi |
|---|---|
| Buat kuis dengan AI | Dari PDF (maksimal 10 MB) atau foto halaman buku (maksimal 10 foto). Pilihan ganda, isian singkat, atau campuran. Gambar di dalam PDF bisa ikut menjadi soal bergambar |
| Kuis langsung | Ruang tunggu dengan QR code, pantauan progres langsung, dan pencatatan pindah tab |
| Hasil dan AI Insight | Nilai, peringkat, soal yang sering salah, dan saran per topik. Nilai bisa diunduh |
| Kisi-kisi | Indikator dan level kognitif per soal, diunduh sebagai Word (Pro) |
| Remedial | Kuis baru untuk siswa di bawah KKM, dari kuis yang sudah selesai (Pro) |
| Kelas | Kode dan QR kelas, persetujuan anggota, kuis kelas, dan rekap nilai CSV |
| Materi kelas | PDF dibagi AI menjadi topik yang bisa dipelajari siswa |
| Paket dan tagihan | Pembayaran QRIS, invoice PDF, dan pengingat perpanjangan lewat email |

**Untuk siswa**

| Fitur | Isi |
|---|---|
| Ikut kuis | Dari HP lewat QR code, tanpa akun untuk kuis terbuka |
| Akun siswa | Profil belajar, daftar kelas, dan riwayat nilai |
| Penjelasan personal | Penjelasan materi dari AI yang disesuaikan dengan hobi, pelajaran favorit, dan gaya bahasa siswa |
| Pembahasan | Kunci dan penjelasan tiap soal setelah guru mengakhiri kuis |

Smartify juga bisa dipasang sebagai aplikasi di HP dan laptop (PWA), dan guru maupun siswa bisa masuk dengan email atau Google.

Cara Kerja
----------

| Langkah | Yang dilakukan pengguna | Yang dikerjakan sistem |
|---|---|---|
| 1. Generate | Guru mengunggah PDF atau foto halaman buku, lalu mengatur jenis soal, tingkat kesulitan, jumlah soal, durasi, dan KKM | Server mengekstrak teks PDF atau membaca tulisan di foto dengan Google Cloud Vision, lalu DeepSeek menyusun soal terstruktur dengan topik, `concept_tags`, kunci jawaban, dan penjelasan. Hasil divalidasi dengan zod |
| 2. Edit dan publikasi | Guru memeriksa, mengedit soal, lalu mempublikasikan kuis | Sistem memvalidasi kepemilikan kuis sebelum status berubah dari `draft` ke `published` |
| 3. Ruang tunggu | Guru menampilkan QR code di kelas | Ruang tunggu terbuka otomatis setelah publikasi, dengan token sesi unik dan tautan join |
| 4. Bergabung | Siswa memindai QR code dan mengisi nama. Untuk kuis kelas, siswa masuk dengan akunnya | Nama divalidasi (2–50 karakter, unik per sesi) dan siswa mendapat token peserta di cookie HTTP-only |
| 5. Mengerjakan | Siswa menjawab soal sampai waktu habis | Timer berbasis server, jawaban tersimpan otomatis, pindah tab dicatat sebagai pelanggaran |
| 6. Hasil | Guru mengakhiri kuis dan membuka hasil | Sistem menilai sisa siswa, menghitung peringkat, dan menyusun analisis kelas |

### Perlindungan selama kuis

- Soal baru dapat diambil setelah guru menekan Mulai.
- Jawaban hanya diterima selama waktu kuis berjalan (toleransi 15 detik), maksimal 500 karakter.
- Pindah tab ke-3 otomatis mengumpulkan kuis siswa tersebut.
- Kunci jawaban dan pembahasan baru dikirim setelah guru mengakhiri kuis.

Paket
-----

| | Starter | Pro | Enterprise |
|---|---|---|---|
| Harga 30 hari | Rp 49.000 | Rp 149.000 | Sesuai kesepakatan |
| Harga 7 hari | Rp 15.000 | Rp 45.000 | Tidak ada |
| Generate per 30 hari | 15 | 60 | Sesuai kesepakatan |
| Generate per 7 hari | 4 | 14 | Tidak ada |
| Nomor soal per generate | maks 20 | maks 30 | Sesuai kesepakatan |
| Kelas aktif | 2 | 5 | Sesuai kesepakatan |
| Penjelasan materi untuk siswa | 250 (7 hari: 60) | 800 (7 hari: 200) | Sesuai kesepakatan |
| Pilihan ganda dan isian singkat | Ya | Ya | Ya |
| Soal campuran dan tingkat Sulit | Tidak | Ya | Ya |
| Remedial dan kisi-kisi | Tidak | Ya | Ya |
| AI Insight | Ya | Ya | Ya |

Kuota dihitung per periode paket yang aktif. Batas per paket didefinisikan di `frontend/lib/subscription/plans.ts` dan `backend/internal/subscription/plans.go`. Pembayaran Starter dan Pro memakai [Mayar](https://mayar.id) (QRIS) dengan biaya layanan 1%. Enterprise tidak memiliki checkout dan diaktifkan secara manual.

Arsitektur
----------

```mermaid
flowchart LR
    Guru[Guru] --> App[Next.js di Vercel]
    Siswa[Siswa] --> App
    App --> Proxy[proxy.ts: validasi JWT dan peran]
    Proxy --> API[Route Handlers Next.js]
    Proxy -- rewrite --> Go[Backend Go Fiber di Coolify]
    API --> DB[(Supabase PostgreSQL dan Storage)]
    API --> DeepSeek[DeepSeek: soal, kisi-kisi, insight, penjelasan]
    API --> Vision[Google Cloud Vision: teks dari foto materi]
    API --> Google[Google OAuth]
    API --> Commons[Wikimedia Commons: gambar penjelasan]
    Go --> DB
    Go --> Resend[Resend: email OTP dan pengingat]
    Go --> Mayar[Mayar: pembayaran QRIS]
    DB -- Realtime --> App
```

**Backend Go** (`backend/internal/httpapi`)

| Endpoint | Tanggung jawab |
|---|---|
| `/api/auth/*` | Registrasi dengan OTP, login, logout, lupa dan reset password |
| `/api/dashboard` | Daftar kuis guru |
| `/api/payment/*` | Checkout QRIS Mayar, cek status transaksi, invoice PDF, dan webhook Mayar (token di URL, status diverifikasi ulang ke Mayar) |
| `/api/user/billing`, `/api/user/quota`, `/api/user/profile` | Tagihan, sisa kuota, dan profil guru |

**Next.js** (`frontend/`)

| Bagian | Tanggung jawab |
|---|---|
| `proxy.ts` | Menjaga rute `/dashboard`, `/generate`, `/quiz`, `/payment`, `/siswa`, dan `/api`; memisahkan akses guru dan siswa |
| `app/api/auth/google` | Masuk dan daftar dengan Google |
| `app/api/generate` | Membaca PDF atau foto materi dan membuat soal lewat DeepSeek |
| `app/api/quiz/[id]/*` | Pengelolaan kuis, ruang tunggu, monitor, hasil, ekspor, kisi-kisi, dan remedial |
| `app/api/join/[token]/*` | Alur peserta kuis: bergabung, soal, jawaban, pelanggaran, submit, hasil |
| `app/api/ai/classroom-analysis` | AI Insight analisis kelas (paket aktif) |
| `app/api/kelas/*`, `app/api/siswa/*` | Kelas, materi, rekap, dan halaman siswa |
| `app/api/foto-profil` | Unggah dan tampilkan foto profil |
| `lib/supabase/server.ts` | Klien Supabase dengan Service Role Key, hanya untuk server (`server-only`) |
| `lib/supabase/client.ts` | Klien Supabase dengan Anon Key, hanya untuk langganan Realtime |

Memulai
-------

### 1. Prasyarat

- Node.js 22
- Go 1.27
- Proyek Supabase
- API key DeepSeek, Mayar, Resend, dan Google Cloud Vision
- Client Google OAuth

### 2. Instalasi

```bash
git clone https://github.com/AdrianAnis/Smartify.git
cd Smartify/frontend
npm install
```

### 3. Konfigurasi environment

Kembali ke folder utama, salin `.env.example` menjadi `.env.local`, lalu isi variabel berikut. Simpan di folder utama, lalu salin juga ke `frontend/.env.local`, karena Next.js hanya membaca file di folder sendiri.

| Variabel | Keterangan |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key, dipakai browser untuk Realtime |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key, hanya di server |
| `JWT_SECRET` | Secret untuk menandatangani JWT |
| `APP_URL` | URL aplikasi, misalnya `http://localhost:3000` |
| `RESEND_API_KEY` | API key Resend |
| `FROM_EMAIL` | Alamat pengirim email, misalnya `Smartify <noreply@domain-anda.com>` |
| `DEEPSEEK_API_KEY` | API key DeepSeek untuk semua fitur AI |
| `DEEPSEEK_MODEL` | Opsional, bawaan `deepseek-chat` |
| `GOOGLE_CLOUD_VISION_API_KEY` | API key Google Cloud Vision untuk membuat soal dari foto materi. Tanpa ini, unggah foto ditolak dan PDF tetap jalan |
| `MAYAR_API_KEY` | API key Mayar |
| `MAYAR_API_URL` | Opsional, bawaan `https://api.mayar.id` (sandbox: `https://api.mayar.io`) |
| `WEBHOOK_MAYAR` | Token rahasia di query `?token=` URL webhook Mayar |
| `GOOGLE_CLIENT_ID` | Client ID Google OAuth |
| `GOOGLE_CLIENT_SECRET` | Client secret Google OAuth |
| `BACKEND_URL` | Alamat backend Go untuk Next.js, bawaan `http://localhost:8080` |
| `PORT` | Port backend Go, bawaan 8080 |
| `COMPANY_NAME`, `COMPANY_ADDRESS` | Data penerbit di invoice PDF |
| `TUNNEL_USER` | Hanya untuk `docker-compose.yml` dengan Cloudflare Tunnel |

Jangan pernah meng-commit `.env.local`.

### 4. Siapkan database

Buat proyek di Supabase, lalu siapkan tabel yang dibutuhkan lewat SQL Editor. Bila muncul error `PGRST205` setelah menambah tabel, muat ulang schema cache:

```sql
NOTIFY pgrst, 'reload schema';
```

Jalankan file di `supabase/migrations/` berurutan dari `0001` sampai nomor terbesar. Tabel `pemeriksaan_kertas`, `lembar_jawaban`, `lembar_nomor`, dan `persetujuan_pemrosesan` di migrasi `0014`, seluruh tabel di migrasi `0015`, serta kolom `kuis.mode_jawaban` di migrasi `0012` tidak dipakai aplikasi ini. Migrasi `0021` sampai `0024` hanya menambah tabel, kolom, status, dan fungsi, tidak menghapus data. Migrasi `0025` mengganti isi profil belajar siswa dan menghapus kolom `penguasaan_awal`, `konteks_lokal`, dan `izin_minat`. Migrasi `0026` menambah tabel materi dan penjelasan personal. Migrasi `0027` menambah kolom `tema_warna` dan `tema_motif` di tabel kelas untuk tampilan kartu. Migrasi `0028` membuat bucket privat `foto-profil` untuk foto profil guru dan siswa. Migrasi `0029` menambah tabel `pemakaian_penjelasan`, kolom profil ringkas di penjelasan personal, jeda 24 jam setelah permintaan gabung ditolak, dan membatasi pemulihan anggota hanya untuk siswa yang dikeluarkan guru.

### 5. Jalankan

Jalankan backend dan frontend di dua terminal.

```bash
cd backend
go run ./cmd/server
```

```bash
cd frontend
npm run dev
```

Backend membaca `../.env.local`. Next.js meneruskan endpoint di tabel Backend Go ke `BACKEND_URL` lewat rewrite di `next.config.ts`.

Buka [http://localhost:3000](http://localhost:3000).

Kelas dan Akun Siswa
--------------------

Fitur kelas mengikuti PRD v0.4 (F1.2, F2, F3, F4.2, F4.3, F5, F6, dan F7.3). Guru membuat kelas, siswa mendaftar dengan akun lalu bergabung lewat kode atau QR, dan nilai kuis kelas masuk ke rekap.

| Bagian | Lokasi |
|---|---|
| Migrasi | `supabase/migrations/0021_kelas_dan_siswa.sql`, `0022_kapasitas_kelas.sql`, `0023_permintaan_gabung.sql`, `0024_hapus_kelas.sql`, `0025_profil_siswa.sql`, `0026_materi_penjelasan.sql`, `0027_tema_kelas.sql`, `0028_foto_profil.sql`, `0029_kuota_penjelasan.sql` |
| Tes database (berjalan dalam transaksi lalu di-rollback) | `supabase/tests/kelas_dan_siswa.test.sql` |
| Halaman guru | `/dashboard/kelas`, `/dashboard/kelas/[id]` (buat dan ubah kelas lewat popup, tab Materi untuk unggah PDF) |
| Halaman siswa | `/siswa` (Beranda), `/siswa/kelas`, `/siswa/kelas/[id]`, `/siswa/nilai`, `/siswa/profil`, `/siswa/gabung/[kode]`, `/siswa/materi/[id]` (penjelasan personal per topik) |
| Pendaftaran siswa | `/auth/register/siswa` (hobi, pelajaran favorit, tentang Anda, lalu akun) |
| API guru | `/api/kelas/**` |
| API siswa | `/api/siswa/**` |

### Keputusan yang diambil

| Topik | Keputusan | Catatan |
|---|---|---|
| Arsitektur (D1) | Backend Go tetap dipakai untuk autentikasi dan pembayaran | Berbeda dari PRD. Fitur kelas ditulis sebagai route handler Next.js |
| ID data | Tetap `bigint`, dengan `public_id` UUID untuk URL | Berbeda dari skema PRD yang memakai UUID sebagai kunci utama |
| Siswa di bawah 18 tahun | Tidak ada alur persetujuan orang tua atau guru | Keputusan pemilik produk karena pengguna adalah siswa SMA. Berbeda dari PRD 11.6 dan D11, perlu ditinjau dari sisi hukum (UU PDP) sebelum rilis |
| Batas kelas per paket (D3) | Starter 2, Pro 5, Enterprise tanpa batas, tanpa paket 0 | Dihitung dari kelas yang ada. Menghapus kelas membebaskan slot |
| Hapus kelas | Tombol ikon merah di detail kelas, dengan konfirmasi | Anggota, permintaan, dan rekap ikut terhapus. Kuis tetap ada tanpa kelas. Ditolak selama ada kuis kelas yang sedang berjalan, agar kuis itu tidak berubah jadi kuis terbuka |
| Kapasitas kelas | Diatur guru, 1 sampai 50 siswa aktif | Bisa diubah kapan saja, tetapi tidak boleh di bawah jumlah siswa aktif. Saat penuh, siswa baru ditolak. Dicek di fungsi database dengan penguncian baris |
| QR kelas | Berisi tautan `/siswa/gabung/[kode]` | Siswa tetap menekan tombol untuk mengirim permintaan, sehingga membuka tautan saja tidak mengubah data |
| Permintaan bergabung | Kode atau QR hanya mengirim permintaan. Siswa masuk kelas setelah guru menerima | Permintaan tersimpan di `kelas_anggota` dengan status `menunggu` sampai diterima, ditolak, atau dibatalkan siswa. Guru melihat nama, email, tanggal akun dibuat, dan kelas lain miliknya yang diikuti siswa. Maksimal 100 permintaan menunggu per kelas |
| Siswa dikeluarkan | Status `dikeluarkan`, peserta kuis yang belum dikumpulkan di kuis kelas yang sedang berjalan ikut dihapus | Siswa hanya bisa kembali jika guru memulihkannya. Siswa yang keluar sendiri atau ditolak bisa mengirim permintaan lagi |
| Kuis untuk kelas | Halaman Buat kuis punya pilihan kelas, juga tombol Buat kuis baru di tab Kuis | Tanpa kelas, alur lama tetap: guru membagikan tautan atau QR kuis sendiri |
| Kode kelas | 6 karakter dari `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` | Tanpa I, O, 0, dan 1 agar tidak tertukar saat diketik |
| Kuis kelas | Kuis yang belum dimulai dipasang ke kelas | Peserta wajib login sebagai anggota aktif, satu akun satu peserta. Kuis yang sudah dimulai tidak bisa dilepas agar rekap tetap |
| Profil belajar | Hobi (maks. 5), pelajaran favorit (maks. 3), cerita singkat tentang diri (maks. 300 karakter), dan gaya bahasa | Diisi saat mendaftar. Jawaban disimpan sementara di `sessionStorage` dan dikirim saat siswa pertama kali masuk dengan email yang sama. Tidak ada izin minat terpisah, sesuai keputusan untuk siswa SMA. Guru tidak melihat isian ini |
| `profil_key` | SHA-256 dari gaya bahasa, hobi, pelajaran favorit, dan cerita tentang diri | Urutan, huruf besar, dan spasi tidak memengaruhi kunci |
| Rate limit gabung kelas | Fail-closed | Rute lama tetap memakai perilaku sebelumnya |
| Materi kelas | Guru mengunggah PDF dari tab Materi. Teks diekstrak, dibagi AI menjadi 1 sampai 8 topik, lalu disimpan 90 hari (D6). File PDF tidak disimpan | Guru wajib mencentang pernyataan bahwa materi tidak berisi data pribadi siswa. Materi kedaluwarsa dihapus saat daftar materi kelas dibuka |
| Kuota materi dan penjelasan (D10) | Setiap unggahan materi memakai 1 kuota generate. Penjelasan siswa per periode: Starter 250 (mingguan 60), Pro 800 (mingguan 200), Enterprise sesuai kesepakatan | Kuota generate dicatat di `generation_logs`, penjelasan di `pemakaian_penjelasan`. Menghapus materi tidak mengembalikan kuota. Setelah jatah penjelasan habis, siswa mendapat penjelasan dari profil yang paling mirip tanpa panggilan AI baru |
| Penjelasan personal (F5) | Dibuat saat siswa membuka topik, sekali per (materi, topik, `profil_key`), lalu dipakai ulang untuk siswa dengan profil sama | Memakai hobi, pelajaran favorit, cerita tentang diri, dan gaya bahasa. Contoh di luar materi diberi label. Siswa hanya bisa membuka materi kelas tempat dia jadi anggota aktif. Penjelasan baru tidak dibuat jika paket guru tidak aktif |
| Gambar penjelasan (F5.4) | Dari Wikimedia Commons dengan lisensi CC0, domain publik, CC BY, atau CC BY-SA | Server hanya memanggil API Commons dengan kata kunci dari AI, bukan URL dari pengguna. Judul, pembuat, lisensi, dan tautan sumber ditampilkan. Jika pencarian gagal, penjelasan tetap tampil tanpa gambar |
| Biaya penjelasan (F5.7) | Model dan token dicatat di `materi` dan `penjelasan_personal` | `biaya_micro_idr` masih kosong karena tarif per token belum ada di kode, dan tabel `usage_events` belum ada |

Perintah
--------

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server development |
| `npm run build` | Build untuk production |
| `npm run start` | Menjalankan hasil build |
| `npm run lint` | Menjalankan ESLint |
| `npm test` | Menjalankan tes frontend |
| `go test ./...` | Menjalankan tes backend, dari folder `backend/` |

Struktur Proyek
---------------

```
frontend/
├── app/
│   ├── (marketing)/         landing page, fitur, harga, artikel, bantuan
│   ├── auth/                login, register guru dan siswa, verify, reset password
│   ├── dashboard/           beranda guru, kuis, kelas, kisi-kisi, remedial, tutorial, tagihan, pengaturan
│   ├── generate/            buat kuis dari PDF atau foto materi
│   ├── quiz/[id]/           detail kuis, waiting-room, monitor, result
│   ├── join/[token]/        alur peserta: join, waiting, play, result
│   ├── siswa/               beranda siswa, kelas, materi, nilai, profil
│   ├── payment/checkout/    checkout paket Starter dan Pro
│   └── api/                 route handlers
├── components/              komponen per fitur
├── lib/                     logika per fitur: ai, auth, quiz, classroom, kelas, materi, remedial, subscription, pwa
├── tests/unit/              tes Vitest
└── proxy.ts                 proteksi rute
backend/
├── cmd/server/              titik masuk server
└── internal/                auth, httpapi, payment, subscription, reminder, mailer, ratelimit, user
supabase/
├── migrations/              skema database
└── tests/                   tes database
```

---

**Smartify** · Precision in Learning.
