create table rate_limits (
  key      text primary key,
  count    integer not null default 0,
  reset_at timestamptz not null
);

alter table rate_limits enable row level security;
grant all on table rate_limits to service_role;

create or replace function rate_limit_hit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, retry_after integer)
language plpgsql
as $$
declare
  v_count integer;
  v_reset timestamptz;
begin
  insert into rate_limits as r (key, count, reset_at)
  values (p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (key) do update
    set count = case when r.reset_at <= now() then 1 else r.count + 1 end,
        reset_at = case
          when r.reset_at <= now() then now() + make_interval(secs => p_window_seconds)
          else r.reset_at
        end
  returning r.count, r.reset_at into v_count, v_reset;

  return query
    select v_count <= p_limit,
           greatest(0, ceil(extract(epoch from (v_reset - now()))))::integer;
end;
$$;

revoke execute on function rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function rate_limit_hit(text, integer, integer) to service_role;
