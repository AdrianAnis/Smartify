begin;

alter table public.kelas_anggota drop constraint if exists kelas_anggota_status_check;
alter table public.kelas_anggota
  add constraint kelas_anggota_status_check
  check (status in ('menunggu', 'aktif', 'ditolak', 'keluar', 'dikeluarkan'));

create index if not exists kelas_anggota_menunggu_idx
  on public.kelas_anggota (kelas_id, updated_at)
  where status = 'menunggu';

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

  if v_status = 'menunggu' then
    return query select 'sudah_menunggu'::text, v_kelas.public_id;
    return;
  end if;

  if v_status = 'dikeluarkan' then
    return query select 'perlu_undangan'::text, null::uuid;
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

create or replace function public.terima_permintaan(p_guru_id bigint, p_kelas_id bigint, p_siswa_id bigint)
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
  if v_status is distinct from 'menunggu' then
    return 'tidak_ditemukan';
  end if;

  select count(*) into v_aktif from public.kelas_anggota
  where kelas_id = p_kelas_id and status = 'aktif';
  if v_aktif >= v_kelas.max_siswa then
    return 'penuh';
  end if;

  update public.kelas_anggota set status = 'aktif', joined_at = now()
  where kelas_id = p_kelas_id and siswa_id = p_siswa_id;
  return 'diterima';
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

revoke execute on function public.gabung_kelas(bigint, text) from public, anon, authenticated;
revoke execute on function public.terima_permintaan(bigint, bigint, bigint) from public, anon, authenticated;
revoke execute on function public.pulihkan_anggota(bigint, bigint, bigint) from public, anon, authenticated;
grant execute on function public.gabung_kelas(bigint, text) to service_role;
grant execute on function public.terima_permintaan(bigint, bigint, bigint) to service_role;
grant execute on function public.pulihkan_anggota(bigint, bigint, bigint) to service_role;

commit;

notify pgrst, 'reload schema';
