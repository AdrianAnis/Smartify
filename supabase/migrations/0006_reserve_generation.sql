create or replace function reserve_generation(
  p_user_id    bigint,
  p_total_soal integer,
  p_limit      integer
)
returns table (allowed boolean, used integer, reservation_id bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_used integer;
  v_id   bigint;
begin
  perform pg_advisory_xact_lock(p_user_id);

  select coalesce(sum(g.total_soal), 0)::integer
    into v_used
    from generation_logs g
   where g.user_id = p_user_id
     and g.created_at > now() - interval '24 hours';

  if v_used + p_total_soal > p_limit then
    return query select false, v_used, null::bigint;
    return;
  end if;

  insert into generation_logs (user_id, total_soal)
  values (p_user_id, p_total_soal)
  returning log_id into v_id;

  return query select true, v_used, v_id;
end;
$$;

revoke execute on function reserve_generation(bigint, integer, integer) from public, anon, authenticated;
grant execute on function reserve_generation(bigint, integer, integer) to service_role;
