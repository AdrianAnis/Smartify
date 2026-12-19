begin;

create table if not exists public.tipe_akun (
  kode text primary key,
  nama text not null
);

insert into public.tipe_akun (kode, nama)
values
  ('smartify_user', 'Pengguna Smartify'),
  ('admin_smartify', 'Admin Smartify')
on conflict (kode) do nothing;

alter table public.users
  add column if not exists tipe_akun text not null default 'smartify_user'
  references public.tipe_akun (kode);

create index if not exists users_admin_smartify_idx
  on public.users (user_id)
  where tipe_akun = 'admin_smartify';

create table if not exists public.console_audit_logs (
  audit_id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  admin_user_id bigint,
  admin_email text,
  target_user_id bigint,
  target_email text,
  action text not null
    check (action in ('ubah_paket', 'ubah_tipe_akun', 'login_berhasil', 'login_gagal', 'logout')),
  old_value jsonb,
  new_value jsonb,
  reason text,
  ip text
);

create index if not exists console_audit_logs_created_idx
  on public.console_audit_logs (created_at desc);

create index if not exists console_audit_logs_target_idx
  on public.console_audit_logs (target_user_id, created_at desc);

create table if not exists public.console_admin_mfa (
  user_id bigint primary key references public.users (user_id) on delete cascade,
  totp_secret_encrypted text not null,
  last_used_step bigint,
  created_at timestamptz not null default now()
);

create table if not exists public.console_sessions (
  session_id bigint generated always as identity primary key,
  token_hash text not null unique,
  user_id bigint not null references public.users (user_id) on delete cascade,
  mfa_verified_at timestamptz,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  ip text,
  user_agent text
);

create index if not exists console_sessions_user_idx
  on public.console_sessions (user_id);

alter table public.tipe_akun enable row level security;
alter table public.console_audit_logs enable row level security;
alter table public.console_admin_mfa enable row level security;
alter table public.console_sessions enable row level security;

revoke all on table public.tipe_akun from anon, authenticated;
revoke all on table public.console_audit_logs from anon, authenticated;
revoke all on table public.console_admin_mfa from anon, authenticated;
revoke all on table public.console_sessions from anon, authenticated;
revoke update, delete, truncate on table public.console_audit_logs from service_role;

create or replace function public.is_direct_db_session()
returns boolean
language sql
stable
as $$
  select session_user in ('postgres', 'supabase_admin');
$$;

create or replace function public.guard_console_admin_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.is_direct_db_session() then
    return coalesce(new, old);
  end if;

  if tg_op = 'INSERT' then
    if new.tipe_akun <> 'smartify_user' then
      raise exception 'Tipe akun hanya bisa diatur langsung di database' using errcode = '42501';
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    if old.tipe_akun = 'admin_smartify' then
      raise exception 'Akun admin hanya bisa dihapus langsung di database' using errcode = '42501';
    end if;
    return old;
  end if;

  if new.tipe_akun is distinct from old.tipe_akun then
    raise exception 'Tipe akun hanya bisa diatur langsung di database' using errcode = '42501';
  end if;

  if old.tipe_akun = 'admin_smartify'
    and (new.password_hash is distinct from old.password_hash or new.email is distinct from old.email) then
    raise exception 'Email dan password admin hanya bisa diubah langsung di database' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists users_guard_console_admin on public.users;
create trigger users_guard_console_admin
  before insert or update or delete on public.users
  for each row execute function public.guard_console_admin_fields();

create or replace function public.log_tipe_akun_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' and new.tipe_akun = 'smartify_user' then
    return null;
  end if;

  if tg_op = 'UPDATE' and new.tipe_akun is not distinct from old.tipe_akun then
    return null;
  end if;

  insert into public.console_audit_logs (target_user_id, target_email, action, old_value, new_value, reason)
  values (
    new.user_id,
    new.email,
    'ubah_tipe_akun',
    case when tg_op = 'UPDATE' then jsonb_build_object('tipe_akun', old.tipe_akun) end,
    jsonb_build_object('tipe_akun', new.tipe_akun),
    'Diubah langsung di database oleh ' || session_user
  );

  return null;
end;
$$;

drop trigger if exists users_log_tipe_akun on public.users;
create trigger users_log_tipe_akun
  after insert or update of tipe_akun on public.users
  for each row execute function public.log_tipe_akun_change();

create or replace function public.block_console_audit_change()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Log audit console tidak bisa diubah atau dihapus' using errcode = '42501';
end;
$$;

drop trigger if exists console_audit_logs_append_only on public.console_audit_logs;
create trigger console_audit_logs_append_only
  before update or delete on public.console_audit_logs
  for each row execute function public.block_console_audit_change();

drop trigger if exists console_audit_logs_no_truncate on public.console_audit_logs;
create trigger console_audit_logs_no_truncate
  before truncate on public.console_audit_logs
  for each statement execute function public.block_console_audit_change();

create or replace function public.guard_console_admin_mfa()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.is_direct_db_session() then
    return coalesce(new, old);
  end if;

  if tg_op = 'UPDATE'
    and new.user_id = old.user_id
    and new.totp_secret_encrypted = old.totp_secret_encrypted
    and new.created_at = old.created_at then
    return new;
  end if;

  raise exception 'Kunci authenticator admin hanya bisa diatur langsung di database' using errcode = '42501';
end;
$$;

drop trigger if exists console_admin_mfa_guard on public.console_admin_mfa;
create trigger console_admin_mfa_guard
  before insert or update or delete on public.console_admin_mfa
  for each row execute function public.guard_console_admin_mfa();

create or replace function public.console_set_subscription(
  p_admin_id bigint,
  p_user_id bigint,
  p_plan_code text,
  p_ends_at timestamptz,
  p_reason text,
  p_ip text
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.users%rowtype;
  v_target public.users%rowtype;
  v_old_periods jsonb;
  v_period_id bigint;
begin
  select * into v_admin from public.users where user_id = p_admin_id;
  if not found or v_admin.tipe_akun <> 'admin_smartify' then
    raise exception 'Hanya admin Smartify yang bisa mengubah paket' using errcode = '42501';
  end if;

  if p_admin_id = p_user_id then
    raise exception 'Admin tidak bisa mengubah paket akunnya sendiri' using errcode = '42501';
  end if;

  if p_reason is null or length(trim(p_reason)) < 10 then
    raise exception 'Alasan wajib diisi, minimal 10 karakter' using errcode = '22023';
  end if;

  if p_plan_code is not null
    and p_plan_code not in ('starter_monthly', 'starter_weekly', 'pro_monthly', 'pro_weekly', 'enterprise') then
    raise exception 'Kode paket tidak dikenal' using errcode = '22023';
  end if;

  if p_plan_code is not null and (p_ends_at is null or p_ends_at <= now()) then
    raise exception 'Tanggal berakhir harus di masa depan' using errcode = '22023';
  end if;

  select * into v_target from public.users where user_id = p_user_id for update;
  if not found then
    raise exception 'Akun tidak ditemukan' using errcode = 'P0002';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object('id', sp.id, 'plan_code', sp.plan_code, 'starts_at', sp.starts_at, 'ends_at', sp.ends_at)
      order by sp.starts_at
    ),
    '[]'::jsonb
  )
  into v_old_periods
  from public.subscription_periods sp
  where sp.user_id = p_user_id
    and sp.ends_at > now();

  update public.subscription_periods
  set ends_at = now()
  where user_id = p_user_id
    and starts_at <= now()
    and ends_at > now();

  update public.subscription_periods
  set ends_at = starts_at
  where user_id = p_user_id
    and starts_at > now();

  if p_plan_code is null then
    update public.users
    set subscription_status = 'free', expired_at = now()
    where user_id = p_user_id;
  else
    insert into public.subscription_periods (user_id, plan_code, starts_at, ends_at)
    values (p_user_id, p_plan_code, now(), p_ends_at)
    returning id into v_period_id;

    update public.users
    set subscription_status = split_part(p_plan_code, '_', 1),
        expired_at = p_ends_at,
        period_started_at = now()
    where user_id = p_user_id;
  end if;

  insert into public.console_audit_logs (
    admin_user_id, admin_email, target_user_id, target_email, action, old_value, new_value, reason, ip
  )
  values (
    v_admin.user_id,
    v_admin.email,
    v_target.user_id,
    v_target.email,
    'ubah_paket',
    jsonb_build_object(
      'subscription_status', v_target.subscription_status,
      'expired_at', v_target.expired_at,
      'periode', v_old_periods
    ),
    jsonb_build_object('plan_code', p_plan_code, 'ends_at', p_ends_at, 'period_id', v_period_id),
    trim(p_reason),
    p_ip
  );

  return v_period_id;
end;
$$;

revoke execute on function public.console_set_subscription(bigint, bigint, text, timestamptz, text, text)
  from public, anon, authenticated;
grant execute on function public.console_set_subscription(bigint, bigint, text, timestamptz, text, text)
  to service_role;

commit;
