begin;

create or replace function public.hapus_kelas(p_guru_id bigint, p_kelas_id bigint)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  perform 1 from public.kelas where kelas_id = p_kelas_id and guru_id = p_guru_id for update;
  if not found then
    return 'tidak_ditemukan';
  end if;

  perform 1 from public.kuis where kelas_id = p_kelas_id and status in ('waiting', 'ongoing') for update;
  if found then
    return 'kuis_berjalan';
  end if;

  update public.kuis set kelas_id = null where kelas_id = p_kelas_id and status in ('draft', 'published');
  delete from public.kelas where kelas_id = p_kelas_id and guru_id = p_guru_id;
  return 'dihapus';
end;
$$;

revoke execute on function public.hapus_kelas(bigint, bigint) from public, anon, authenticated;
grant execute on function public.hapus_kelas(bigint, bigint) to service_role;

commit;

notify pgrst, 'reload schema';
