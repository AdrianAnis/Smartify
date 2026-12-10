-- Sama seperti kuis: soal, pilihan jawaban, dan peserta kuis juga dipanggil lewat
-- URL/body request di sisi guru (edit soal, kick peserta). ID berurutan tetap
-- dipakai internal untuk join; public_id (UUID acak) dipakai untuk "memanggil" baris
-- ini dari luar.

begin;

alter table public.soal
  add column if not exists public_id uuid not null default gen_random_uuid();
create unique index if not exists soal_public_id_key on public.soal (public_id);

alter table public.pilihan_jawaban
  add column if not exists public_id uuid not null default gen_random_uuid();
create unique index if not exists pilihan_jawaban_public_id_key on public.pilihan_jawaban (public_id);

alter table public.peserta_kuis
  add column if not exists public_id uuid not null default gen_random_uuid();
create unique index if not exists peserta_kuis_public_id_key on public.peserta_kuis (public_id);

commit;
