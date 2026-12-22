begin;

alter table public.users drop constraint if exists users_role_check;
alter table public.users
  add constraint users_role_check check (role in ('guru', 'siswa', 'admin'));

alter table public.temporary_registrations
  add column if not exists role text not null default 'guru';
alter table public.temporary_registrations drop constraint if exists temporary_registrations_role_check;
alter table public.temporary_registrations
  add constraint temporary_registrations_role_check check (role in ('guru', 'siswa'));

create table if not exists public.kelas (
  kelas_id        bigint generated always as identity primary key,
  public_id       uuid not null default gen_random_uuid() unique,
  guru_id         bigint not null references public.users (user_id) on delete cascade,
  nama            varchar(100) not null check (char_length(btrim(nama)) >= 2),
  jenjang         text not null check (jenjang in ('SMA', 'SMK', 'MA')),
  mata_pelajaran  varchar(100),
  tahun_ajaran    varchar(9) not null check (tahun_ajaran ~ '^[0-9]{4}/[0-9]{4}$'),
  kode_gabung     char(6) not null unique check (kode_gabung ~ '^[A-HJ-NP-Z2-9]{6}$'),
  max_siswa       smallint not null default 50 check (max_siswa between 1 and 50),
  is_archived     boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists kelas_guru_id_idx on public.kelas (guru_id);

drop trigger if exists kelas_set_updated_at on public.kelas;
create trigger kelas_set_updated_at
  before update on public.kelas
  for each row execute function public.set_updated_at();

create table if not exists public.kelas_anggota (
  kelas_id    bigint not null references public.kelas (kelas_id) on delete cascade,
  siswa_id    bigint not null references public.users (user_id) on delete cascade,
  status      text not null default 'aktif' check (status in ('aktif', 'keluar', 'dikeluarkan')),
  joined_at   timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (kelas_id, siswa_id)
);
create index if not exists kelas_anggota_siswa_id_idx on public.kelas_anggota (siswa_id);

drop trigger if exists kelas_anggota_set_updated_at on public.kelas_anggota;
create trigger kelas_anggota_set_updated_at
  before update on public.kelas_anggota
  for each row execute function public.set_updated_at();

create table if not exists public.profil_belajar (
  siswa_id         bigint primary key references public.users (user_id) on delete cascade,
  penguasaan_awal  text not null check (penguasaan_awal in ('belum', 'sebagian', 'cukup')),
  tingkat_bacaan   text not null default 'menengah' check (tingkat_bacaan in ('dasar', 'menengah', 'lanjut')),
  konteks_lokal    varchar(100),
  izin_minat       boolean not null default false,
  minat            text[] not null default '{}' check (cardinality(minat) <= 5),
  profil_key       text not null check (profil_key ~ '^[0-9a-f]{64}$'),
  updated_at       timestamptz not null default now(),
  constraint profil_belajar_minat_butuh_izin check (izin_minat or cardinality(minat) = 0)
);

drop trigger if exists profil_belajar_set_updated_at on public.profil_belajar;
create trigger profil_belajar_set_updated_at
  before update on public.profil_belajar
  for each row execute function public.set_updated_at();

alter table public.kuis
  add column if not exists kelas_id bigint references public.kelas (kelas_id) on delete set null;
create index if not exists kuis_kelas_id_idx on public.kuis (kelas_id) where kelas_id is not null;

alter table public.peserta_kuis
  add column if not exists siswa_id bigint references public.users (user_id) on delete set null;
create unique index if not exists peserta_kuis_kuis_siswa_key
  on public.peserta_kuis (kuis_id, siswa_id) where siswa_id is not null;
create index if not exists peserta_kuis_siswa_id_idx on public.peserta_kuis (siswa_id) where siswa_id is not null;

create or replace view public.rekap_kelas with (security_invoker = true) as
select
  ka.kelas_id,
  ka.siswa_id,
  ka.status as status_anggota,
  q.kuis_id,
  q.kkm,
  h.score,
  h.status_kelulusan
from public.kuis q
join public.kelas_anggota ka on ka.kelas_id = q.kelas_id
left join public.peserta_kuis p on p.kuis_id = q.kuis_id and p.siswa_id = ka.siswa_id
left join public.hasil_kuis h on h.peserta_id = p.peserta_id
where q.kelas_id is not null
  and q.status = 'selesai';

alter table public.kelas enable row level security;
alter table public.kelas_anggota enable row level security;
alter table public.profil_belajar enable row level security;

revoke all on table public.kelas from anon, authenticated;
revoke all on table public.kelas_anggota from anon, authenticated;
revoke all on table public.profil_belajar from anon, authenticated;
revoke all on table public.rekap_kelas from anon, authenticated;

create or replace function public.buat_kelas(
  p_guru_id bigint,
  p_nama text,
  p_jenjang text,
  p_mata_pelajaran text,
  p_tahun_ajaran text,
  p_kode_gabung text,
  p_batas_kelas integer
)
returns table (hasil text, kelas_public_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_jumlah integer;
  v_public_id uuid;
begin
  select role into v_role from public.users where user_id = p_guru_id for update;
  if v_role is distinct from 'guru' then
    return query select 'bukan_guru'::text, null::uuid;
    return;
  end if;

  if p_batas_kelas is not null then
    select count(*) into v_jumlah from public.kelas where guru_id = p_guru_id and not is_archived;
    if v_jumlah >= p_batas_kelas then
      return query select 'batas_tercapai'::text, null::uuid;
      return;
    end if;
  end if;

  begin
    insert into public.kelas (guru_id, nama, jenjang, mata_pelajaran, tahun_ajaran, kode_gabung)
    values (p_guru_id, btrim(p_nama), p_jenjang, nullif(btrim(p_mata_pelajaran), ''), p_tahun_ajaran, p_kode_gabung)
    returning public_id into v_public_id;
  exception when unique_violation then
    return query select 'kode_bentrok'::text, null::uuid;
    return;
  end;

  return query select 'dibuat'::text, v_public_id;
end;
$$;

create or replace function public.atur_arsip_kelas(
  p_guru_id bigint,
  p_kelas_id bigint,
  p_arsip boolean,
  p_batas_kelas integer
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kelas public.kelas%rowtype;
  v_jumlah integer;
begin
  perform 1 from public.users where user_id = p_guru_id for update;

  select * into v_kelas from public.kelas where kelas_id = p_kelas_id and guru_id = p_guru_id for update;
  if not found then
    return 'tidak_ditemukan';
  end if;

  if v_kelas.is_archived = p_arsip then
    return 'tidak_berubah';
  end if;

  if not p_arsip and p_batas_kelas is not null then
    select count(*) into v_jumlah from public.kelas where guru_id = p_guru_id and not is_archived;
    if v_jumlah >= p_batas_kelas then
      return 'batas_tercapai';
    end if;
  end if;

  update public.kelas set is_archived = p_arsip where kelas_id = p_kelas_id;
  return 'diubah';
end;
$$;

create or replace function public.gabung_kelas(p_siswa_id bigint, p_kode_gabung text)
returns table (hasil text, kelas_public_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kelas public.kelas%rowtype;
  v_role text;
  v_status text;
  v_aktif integer;
begin
  select role into v_role from public.users where user_id = p_siswa_id;
  if v_role is distinct from 'siswa' then
    return query select 'bukan_siswa'::text, null::uuid;
    return;
  end if;

  select * into v_kelas from public.kelas where kode_gabung = upper(btrim(p_kode_gabung)) for update;
  if not found then
    return query select 'tidak_ditemukan'::text, null::uuid;
    return;
  end if;

  if v_kelas.is_archived then
    return query select 'diarsipkan'::text, null::uuid;
    return;
  end if;

  select status into v_status from public.kelas_anggota
  where kelas_id = v_kelas.kelas_id and siswa_id = p_siswa_id;

  if v_status = 'aktif' then
    return query select 'sudah_anggota'::text, v_kelas.public_id;
    return;
  end if;

  if v_status is not null then
    return query select 'perlu_undangan'::text, null::uuid;
    return;
  end if;

  select count(*) into v_aktif from public.kelas_anggota
  where kelas_id = v_kelas.kelas_id and status = 'aktif';
  if v_aktif >= v_kelas.max_siswa then
    return query select 'penuh'::text, null::uuid;
    return;
  end if;

  insert into public.kelas_anggota (kelas_id, siswa_id) values (v_kelas.kelas_id, p_siswa_id);
  return query select 'bergabung'::text, v_kelas.public_id;
end;
$$;

create or replace function public.pulihkan_anggota(p_guru_id bigint, p_kelas_id bigint, p_siswa_id bigint)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kelas public.kelas%rowtype;
  v_status text;
  v_aktif integer;
begin
  select * into v_kelas from public.kelas where kelas_id = p_kelas_id and guru_id = p_guru_id for update;
  if not found then
    return 'tidak_ditemukan';
  end if;

  if v_kelas.is_archived then
    return 'diarsipkan';
  end if;

  select status into v_status from public.kelas_anggota
  where kelas_id = p_kelas_id and siswa_id = p_siswa_id for update;
  if v_status is null then
    return 'tidak_ditemukan';
  end if;
  if v_status = 'aktif' then
    return 'tidak_berubah';
  end if;

  select count(*) into v_aktif from public.kelas_anggota
  where kelas_id = p_kelas_id and status = 'aktif';
  if v_aktif >= v_kelas.max_siswa then
    return 'penuh';
  end if;

  update public.kelas_anggota set status = 'aktif'
  where kelas_id = p_kelas_id and siswa_id = p_siswa_id;
  return 'dipulihkan';
end;
$$;

revoke execute on function public.buat_kelas(bigint, text, text, text, text, text, integer) from public, anon, authenticated;
revoke execute on function public.atur_arsip_kelas(bigint, bigint, boolean, integer) from public, anon, authenticated;
revoke execute on function public.gabung_kelas(bigint, text) from public, anon, authenticated;
revoke execute on function public.pulihkan_anggota(bigint, bigint, bigint) from public, anon, authenticated;

grant execute on function public.buat_kelas(bigint, text, text, text, text, text, integer) to service_role;
grant execute on function public.atur_arsip_kelas(bigint, bigint, boolean, integer) to service_role;
grant execute on function public.gabung_kelas(bigint, text) to service_role;
grant execute on function public.pulihkan_anggota(bigint, bigint, bigint) to service_role;

commit;

notify pgrst, 'reload schema';
