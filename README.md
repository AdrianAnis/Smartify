<div align="center">

<img src="public/logo_smartify.svg" alt="Smartify" width="360">

<h1>Soal tersusun otomatis. Kelas berjalan lebih cerdas.</h1>

<p>
  Platform pembuat kuis berbasis AI untuk guru dan siswa di Indonesia.<br>
  Unggah materi PDF, jalankan kuis langsung di kelas lewat QR code,<br>
  lalu baca hasil belajar siswa tanpa menghitung manual.
</p>

<p>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/NEXT.JS-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white&labelColor=555555" alt="Next.js 16"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/REACT-19-087EA4?style=for-the-badge&logo=react&logoColor=white&labelColor=555555" alt="React 19"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/-TYPESCRIPT-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/TAILWIND-V4-0EA5E9?style=for-the-badge&logo=tailwindcss&logoColor=white&labelColor=555555" alt="Tailwind CSS v4"></a>
  <a href="https://supabase.com"><img src="https://img.shields.io/badge/-SUPABASE-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase"></a>
  <a href="https://www.deepseek.com"><img src="https://img.shields.io/badge/DEEPSEEK-CHAT-4D6BFE?style=for-the-badge&logoColor=white&labelColor=555555" alt="DeepSeek"></a>
</p>

<p>
  <a href="https://smartifyedu.web.id"><b>Live Demo</b></a> ·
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

- **Menyusun soal:** dari dokumen materi menjadi soal lengkap dengan kunci dan penjelasan.
- **Menjalankan kuis:** siswa bergabung lewat QR code tanpa membuat akun, guru memantau progres langsung.
- **Membaca hasil:** nilai, peringkat, dan analisis topik terkumpul otomatis.

Cara Kerja
----------

| Langkah | Yang dilakukan pengguna | Yang dikerjakan sistem |
|---|---|---|
| 1. Generate | Guru mengunggah PDF materi dan mengatur jenis soal, tingkat kesulitan, jumlah soal, durasi, dan KKM | Server mengekstrak teks PDF, lalu DeepSeek menyusun soal terstruktur dengan topik, `concept_tags`, kunci jawaban, dan penjelasan. Hasil divalidasi dengan zod |
| 2. Edit dan publikasi | Guru memeriksa, mengedit soal, lalu mempublikasikan kuis | Sistem memvalidasi kepemilikan kuis sebelum status berubah dari `draft` ke `published` |
| 3. Ruang tunggu | Guru membuka ruang tunggu dan menampilkan QR code | Sistem membuat token sesi unik dan tautan join |
| 4. Bergabung | Siswa memindai QR code dan mengisi nama | Nama divalidasi (2–50 karakter, unik per sesi) dan siswa mendapat token peserta di cookie HTTP-only |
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
| Harga | Rp 49.000 / 30 hari | Rp 149.000 / 30 hari | Custom, minimal Rp 1.500.000 / bulan |
| Generate per periode | 15 | 60 | Sesuai kesepakatan |
| Nomor soal per generate | maks 20 | maks 30 | Sesuai kesepakatan |
| Pilihan ganda dan isian singkat | Ya | Ya | Ya |
| Soal campuran dan tingkat Sulit | Tidak | Ya | Ya |
| Remedial dan kisi-kisi | Tidak | Ya | Ya |
| AI Insight | Ya | Ya | Ya |
| AI Chatbot dan pemeriksa kertas | Tidak | Ya | Sesuai kesepakatan |

Periode kuota 30 hari dihitung sejak aktivasi atau perpanjangan terakhir. Batas per paket didefinisikan di `lib/subscription/plans.ts`. Pembayaran Starter dan Pro memakai [Mayar](https://mayar.id) (QRIS). Enterprise tidak memiliki checkout dan diaktifkan secara manual.

Arsitektur
----------

```mermaid
flowchart LR
    Guru[Guru] --> App[Next.js App Router]
    Siswa[Siswa] --> App
    App --> Proxy[proxy.ts: validasi JWT]
    App --> API[Route Handlers]
    API --> DB[(Supabase PostgreSQL)]
    API --> DeepSeek[DeepSeek API]
    API --> Resend[Resend: email OTP]
    API --> Mayar[Mayar: pembayaran]
    DB -- Realtime --> App
```

| Bagian | Tanggung jawab |
|---|---|
| `proxy.ts` | Menjaga rute `/dashboard`, `/generate`, `/quiz`, dan `/payment`; mengarahkan ke login bila JWT tidak valid |
| `app/api/auth/*` | Registrasi dengan OTP, login, Google OAuth, logout, lupa dan reset password |
| `app/api/generate` | Unggah PDF, ekstraksi teks, dan generate soal lewat DeepSeek |
| `app/api/quiz/[id]/*` | Pengelolaan kuis, ruang tunggu, monitor, akhir sesi, hasil, dan ekspor CSV |
| `app/api/join/[token]/*` | Alur siswa: bergabung, soal, jawaban, pelanggaran, submit, hasil |
| `app/api/ai/classroom-analysis` | AI Insight analisis kelas (paket aktif) |
| `app/api/payment/*` | Checkout QRIS Mayar, cek status transaksi, dan webhook Mayar (token di URL, status diverifikasi ulang ke Mayar) |
| `lib/supabase/server.ts` | Klien Supabase dengan Service Role Key, hanya untuk server (`server-only`) |
| `lib/supabase/client.ts` | Klien Supabase dengan Anon Key, hanya untuk langganan Realtime |

Memulai
-------

### 1. Prasyarat

- Node.js 20 atau lebih baru
- Proyek Supabase
- API key DeepSeek, Mayar, dan Resend

### Backend Go (Fiber)

Endpoint pembayaran, billing, dan kuota dilayani oleh backend Go di folder `backend/`. Next.js meneruskan path tersebut lewat rewrite di `next.config.ts`.

```bash
cd backend
go test ./...
go run ./cmd/server          # membaca ../.env.local, port PORT (bawaan 8080)
```

Folder `frontend/` berisi aplikasi Next.js, dan `backend/` berisi server Go. Next.js meneruskan `/api/payment/*`, `/api/user/billing`, dan `/api/user/quota` ke `BACKEND_URL` (bawaan `http://localhost:8080`). Endpoint lain masih di Next.js dan akan dipindah bertahap.

### 2. Instalasi

```bash
git clone https://github.com/AdrianAnis/Smartify.git
cd Smartify/frontend
npm install
```

### 3. Konfigurasi environment

Salin `.env.example` menjadi `.env.local`, lalu isi variabel berikut. Simpan di folder utama, lalu salin juga ke `frontend/.env.local`, karena Next.js hanya membaca file di folder sendiri.

| Variabel | Keterangan |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key, dipakai browser untuk Realtime |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key, hanya di server |
| `JWT_SECRET` | Secret untuk menandatangani JWT |
| `APP_URL` | URL aplikasi, misalnya `http://localhost:3000` |
| `RESEND_API_KEY` | API key Resend |
| `FROM_EMAIL` | Alamat pengirim email, misalnya `Smartify <noreply@domain-anda.com>` |
| `DEEPSEEK_API_KEY` | API key DeepSeek untuk generate soal |
| `DEEPSEEK_MODEL` | Opsional, bawaan `deepseek-chat` |
| `API_GEMINI_QUIZ` | Key Gemini yang dipakai fitur analisis kelas |
| `GEMINI_MODEL` | Opsional, model Gemini untuk analisis kelas |
| `MAYAR_API_KEY` | API key Mayar |
| `MAYAR_API_URL` | Opsional, bawaan `https://api.mayar.id` (sandbox: `https://api.mayar.io`) |
| `WEBHOOK_MAYAR` | Token rahasia di query `?token=` URL webhook Mayar |
| `GOOGLE_CLIENT_ID` | Client ID Google OAuth |
| `GOOGLE_CLIENT_SECRET` | Client secret Google OAuth |

Jangan pernah meng-commit `.env.local`.

### 4. Siapkan database

Buat proyek di Supabase, lalu siapkan tabel yang dibutuhkan lewat SQL Editor. Bila muncul error `PGRST205` setelah menambah tabel, muat ulang schema cache:

```sql
NOTIFY pgrst, 'reload schema';
```

### 5. Jalankan

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

Perintah
--------

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server development |
| `npm run build` | Build untuk production |
| `npm run start` | Menjalankan hasil build |
| `npm run lint` | Menjalankan ESLint |

Struktur Proyek
---------------

```
app/
├── page.tsx                 landing page
├── auth/                    login, register, verify, forgot dan reset password
├── dashboard/               dashboard guru dan billing
├── generate/                generate kuis dari PDF
├── quiz/[id]/               preview, waiting-room, monitor, result
├── join/[token]/            alur siswa: join, waiting, play, result
├── payment/checkout/        checkout paket Starter dan Pro
└── api/                     route handlers
components/
├── landing/                 komponen landing page
├── auth/  billing/  dashboard/  classroom/  quiz/  ui/
lib/
├── auth/                    JWT, sesi, rate limit, Google OAuth
├── quiz/                    generate soal dan tipe data
├── subscription/            paket dan kuota
├── supabase/                klien server dan browser
└── email/                   pengiriman email lewat Resend
proxy.ts                     proteksi rute
```

---

**Smartify** · Precision in Learning.
