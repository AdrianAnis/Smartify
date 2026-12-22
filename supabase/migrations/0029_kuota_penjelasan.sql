begin;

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
  v_menunggu integer;
  v_diubah timestamptz;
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

  select status, updated_at into v_status, v_diubah from public.kelas_anggota
  where kelas_id = v_kelas.kelas_id and siswa_id = p_siswa_id;

  if v_status = 'aktif' then
    return query select 'sudah_anggota'::text, v_kelas.public_id;
    return;
  end if;

  if v_status = 'menunggu' then
    return query select 'sudah_menunggu'::text, v_kelas.public_id;
    return;
  end if;

  if v_status = 'dikeluarkan' then
    return query select 'perlu_undangan'::text, null::uuid;
    return;
  end if;

  if v_status = 'ditolak' and v_diubah > now() - interval '24 hours' then
    return query select 'baru_ditolak'::text, null::uuid;
    return;
  end if;

  select count(*) into v_aktif from public.kelas_anggota
  where kelas_id = v_kelas.kelas_id and status = 'aktif';
  if v_aktif >= v_kelas.max_siswa then
    return query select 'penuh'::text, null::uuid;
    return;
  end if;

  select count(*) into v_menunggu from public.kelas_anggota
  where kelas_id = v_kelas.kelas_id and status = 'menunggu';
  if v_menunggu >= 100 then
    return query select 'antrean_penuh'::text, null::uuid;
    return;
  end if;

  if v_status is null then
    insert into public.kelas_anggota (kelas_id, siswa_id, status)
    values (v_kelas.kelas_id, p_siswa_id, 'menunggu');
  else
    update public.kelas_anggota set status = 'menunggu'
    where kelas_id = v_kelas.kelas_id and siswa_id = p_siswa_id;
  end if;

  return query select 'menunggu'::text, v_kelas.public_id;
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
  if v_status is null or v_status not in ('aktif', 'keluar', 'dikeluarkan') then
    return 'tidak_ditemukan';
  end if;
  if v_status = 'aktif' then
    return 'tidak_berubah';
  end if;
  if v_status = 'keluar' then
    return 'keluar_sendiri';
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

alter table public.penjelasan_personal add column if not exists tingkat_bacaan text;
alter table public.penjelasan_personal add column if not exists hobi text[] not null default '{}';

create table if not exists public.pemakaian_penjelasan (
  pemakaian_id bigint generated always as identity primary key,
  guru_id bigint not null references public.users (user_id) on delete cascade,
  dibuat_at timestamptz not null default now()
);

create index if not exists pemakaian_penjelasan_guru_id_idx on public.pemakaian_penjelasan (guru_id, dibuat_at desc);

alter table public.pemakaian_penjelasan enable row level security;
revoke all on table public.pemakaian_penjelasan from anon, authenticated;

create or replace function public.reserve_penjelasan(
  p_guru_id bigint,
  p_period_start timestamptz,
  p_batas integer
)
returns table (allowed boolean, used integer, pemakaian_id bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_used integer;
  v_id bigint;
begin
  perform pg_advisory_xact_lock(p_guru_id);

  select count(*)::integer into v_used
  from public.pemakaian_penjelasan
  where guru_id = p_guru_id
    and dibuat_at >= p_period_start;

  if v_used >= p_batas then
    return query select false, v_used, null::bigint;
    return;
  end if;

  insert into public.pemakaian_penjelasan (guru_id)
  values (p_guru_id)
  returning pemakaian_penjelasan.pemakaian_id into v_id;

  return query select true, v_used + 1, v_id;
end;
$$;

revoke execute on function public.gabung_kelas(bigint, text) from public, anon, authenticated;
revoke execute on function public.pulihkan_anggota(bigint, bigint, bigint) from public, anon, authenticated;
revoke execute on function public.reserve_penjelasan(bigint, timestamptz, integer) from public, anon, authenticated;
grant execute on function public.gabung_kelas(bigint, text) to service_role;
grant execute on function public.pulihkan_anggota(bigint, bigint, bigint) to service_role;
grant execute on function public.reserve_penjelasan(bigint, timestamptz, integer) to service_role;

commit;

notify pgrst, 'reload schema';
