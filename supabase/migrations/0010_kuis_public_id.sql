-- ID kuis yang dipakai di URL/API publik tidak boleh berurutan dan gampang ditebak.
-- kuis_id (bigint berurutan) tetap dipakai internal untuk join antar tabel;
-- public_id (UUID acak) yang dipakai untuk "memanggil" kuis dari luar (URL, API).

begin;

alter table public.kuis
  add column if not exists public_id uuid not null default gen_random_uuid();

create unique index if not exists kuis_public_id_key on public.kuis (public_id);

commit;
