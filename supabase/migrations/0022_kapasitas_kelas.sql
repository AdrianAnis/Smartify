begin;

drop function if exists public.buat_kelas(bigint, text, text, text, text, text, integer);

create or replace function public.buat_kelas(
  p_guru_id bigint,
  p_nama text,
  p_jenjang text,
  p_mata_pelajaran text,
  p_tahun_ajaran text,
  p_kode_gabung text,
  p_max_siswa smallint,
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
    insert into public.kelas (guru_id, nama, jenjang, mata_pelajaran, tahun_ajaran, kode_gabung, max_siswa)
    values (p_guru_id, btrim(p_nama), p_jenjang, nullif(btrim(p_mata_pelajaran), ''), p_tahun_ajaran, p_kode_gabung, p_max_siswa)
    returning public_id into v_public_id;
  exception when unique_violation then
    return query select 'kode_bentrok'::text, null::uuid;
    return;
  end;

  return query select 'dibuat'::text, v_public_id;
end;
$$;

create or replace function public.atur_kapasitas_kelas(p_guru_id bigint, p_kelas_id bigint, p_max_siswa smallint)
returns table (hasil text, jumlah_aktif integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_aktif integer;
begin
  perform 1 from public.kelas where kelas_id = p_kelas_id and guru_id = p_guru_id for update;
  if not found then
    return query select 'tidak_ditemukan'::text, 0;
    return;
  end if;

  select count(*) into v_aktif from public.kelas_anggota where kelas_id = p_kelas_id and status = 'aktif';
  if p_max_siswa < v_aktif then
    return query select 'di_bawah_anggota'::text, v_aktif;
    return;
  end if;

  update public.kelas set max_siswa = p_max_siswa where kelas_id = p_kelas_id;
  return query select 'diubah'::text, v_aktif;
end;
$$;

revoke execute on function public.buat_kelas(bigint, text, text, text, text, text, smallint, integer) from public, anon, authenticated;
revoke execute on function public.atur_kapasitas_kelas(bigint, bigint, smallint) from public, anon, authenticated;
grant execute on function public.buat_kelas(bigint, text, text, text, text, text, smallint, integer) to service_role;
grant execute on function public.atur_kapasitas_kelas(bigint, bigint, smallint) to service_role;

commit;

notify pgrst, 'reload schema';
