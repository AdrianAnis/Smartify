alter table public.profil_belajar drop constraint if exists profil_belajar_minat_butuh_izin;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profil_belajar' and column_name = 'minat'
  ) then
    alter table public.profil_belajar rename column minat to hobi;
  end if;
end $$;

alter table public.profil_belajar
  drop column if exists penguasaan_awal,
  drop column if exists konteks_lokal,
  drop column if exists izin_minat,
  add column if not exists mapel_favorit text[] not null default '{}',
  add column if not exists tentang_diri varchar(300);

alter table public.profil_belajar drop constraint if exists profil_belajar_mapel_favorit_maks;
alter table public.profil_belajar
  add constraint profil_belajar_mapel_favorit_maks check (cardinality(mapel_favorit) <= 3);
