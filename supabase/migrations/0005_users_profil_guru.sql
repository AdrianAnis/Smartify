begin;

alter table public.users
  add column if not exists sekolah text,
  add column if not exists mata_pelajaran text,
  add column if not exists lama_mengajar_tahun smallint;

alter table public.users
  drop constraint if exists users_sekolah_length_check,
  drop constraint if exists users_mata_pelajaran_length_check,
  drop constraint if exists users_lama_mengajar_tahun_check;

alter table public.users
  add constraint users_sekolah_length_check check (char_length(sekolah) <= 150),
  add constraint users_mata_pelajaran_length_check check (char_length(mata_pelajaran) <= 100),
  add constraint users_lama_mengajar_tahun_check check (lama_mengajar_tahun between 0 and 60);

commit;
