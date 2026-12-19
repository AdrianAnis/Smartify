begin;

create table if not exists public.pesan_asisten (
  pesan_id bigint generated always as identity primary key,
  guru_id bigint not null references public.users (user_id) on delete cascade,
  peran text not null check (peran in ('guru', 'asisten')),
  isi text not null check (char_length(isi) between 1 and 4000),
  tautan jsonb not null default '[]'::jsonb,
  dibuat_at timestamptz not null default now()
);

create index if not exists pesan_asisten_guru_id_idx on public.pesan_asisten (guru_id, pesan_id desc);

create table if not exists public.pemakaian_asisten (
  pemakaian_id bigint generated always as identity primary key,
  guru_id bigint not null references public.users (user_id) on delete cascade,
  model text,
  prompt_tokens integer not null default 0,
  completion_tokens integer not null default 0,
  dibuat_at timestamptz not null default now()
);

create index if not exists pemakaian_asisten_guru_id_idx on public.pemakaian_asisten (guru_id, dibuat_at desc);

create table if not exists public.aksi_asisten (
  aksi_id bigint generated always as identity primary key,
  public_id uuid not null default gen_random_uuid() unique,
  guru_id bigint not null references public.users (user_id) on delete cascade,
  pesan_id bigint references public.pesan_asisten (pesan_id) on delete set null,
  kuis_id bigint not null references public.kuis (kuis_id) on delete cascade,
  jenis text not null check (jenis in ('buat_kisi_kisi', 'buat_remedial')),
  parameter jsonb not null,
  ringkasan text not null check (char_length(ringkasan) between 1 and 300),
  status text not null default 'menunggu'
    check (status in ('menunggu', 'diproses', 'selesai', 'dibatalkan', 'gagal')),
  hasil_href text check (char_length(hasil_href) <= 200),
  pesan_gagal text check (char_length(pesan_gagal) <= 300),
  dibuat_at timestamptz not null default now(),
  selesai_at timestamptz
);

create index if not exists aksi_asisten_pesan_id_idx on public.aksi_asisten (pesan_id);
create index if not exists aksi_asisten_guru_id_idx on public.aksi_asisten (guru_id, status);

create table if not exists public.log_audit_asisten (
  log_id bigint generated always as identity primary key,
  guru_id bigint not null references public.users (user_id) on delete cascade,
  tool text not null check (char_length(tool) <= 40),
  kuis_id bigint references public.kuis (kuis_id) on delete set null,
  berhasil boolean not null,
  ringkasan text not null default '' check (char_length(ringkasan) <= 200),
  dibuat_at timestamptz not null default now()
);

create index if not exists log_audit_asisten_guru_id_idx on public.log_audit_asisten (guru_id, dibuat_at desc);

alter table public.pesan_asisten enable row level security;
alter table public.pemakaian_asisten enable row level security;
alter table public.aksi_asisten enable row level security;
alter table public.log_audit_asisten enable row level security;

create or replace function public.reserve_asisten_pesan(
  p_user_id bigint,
  p_period_start timestamptz,
  p_max_messages integer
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
  perform pg_advisory_xact_lock(p_user_id);

  select count(*)::integer into v_used
  from public.pemakaian_asisten
  where guru_id = p_user_id
    and dibuat_at >= p_period_start;

  if v_used >= p_max_messages then
    return query select false, v_used, null::bigint;
    return;
  end if;

  insert into public.pemakaian_asisten (guru_id)
  values (p_user_id)
  returning pemakaian_asisten.pemakaian_id into v_id;

  return query select true, v_used + 1, v_id;
end;
$$;

revoke execute on function public.reserve_asisten_pesan(bigint, timestamptz, integer) from public, anon, authenticated;
grant execute on function public.reserve_asisten_pesan(bigint, timestamptz, integer) to service_role;

commit;
