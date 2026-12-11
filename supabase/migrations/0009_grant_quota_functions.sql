begin;

grant execute on function public.reserve_generation_period(bigint, integer, timestamptz, integer) to service_role;
grant execute on function public.reserve_paper_sheets(bigint, bigint, timestamptz, integer) to service_role;

commit;
