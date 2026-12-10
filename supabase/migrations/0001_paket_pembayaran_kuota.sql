-- Paket Starter/Pro/Enterprise, kuota per periode 30 hari, dan pembayaran Mayar.
-- Belum ada baseline skema di repo. Migrasi ini hanya memuat perubahan yang dibutuhkan kode.

begin;

alter table public.users
  drop constraint if exists users_subscription_status_check;

alter table public.users
  add constraint users_subscription_status_check
  check (subscription_status in ('free', 'premium', 'starter', 'pro', 'enterprise'));

update public.users
set subscription_status = 'pro'
where subscription_status = 'premium';

alter table public.users
  drop constraint if exists users_subscription_status_check;

alter table public.users
  add constraint users_subscription_status_check
  check (subscription_status in ('free', 'starter', 'pro', 'enterprise'));

alter table public.users
  add column if not exists period_started_at timestamptz;

alter table public.generation_logs
  add column if not exists model text,
  add column if not exists prompt_tokens integer,
  add column if not exists completion_tokens integer;

alter table public.payment_transactions
  add column if not exists plan_id text,
  add column if not exists internal_ref uuid,
  add column if not exists external_id text,
  add column if not exists checkout_url text,
  add column if not exists expires_at timestamptz,
  add column if not exists paid_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists payment_transactions_internal_ref_key
  on public.payment_transactions (internal_ref);

create unique index if not exists payment_transactions_external_id_key
  on public.payment_transactions (external_id)
  where external_id is not null;

alter table public.payment_transactions
  drop constraint if exists payment_transactions_status_check;

alter table public.payment_transactions
  add constraint payment_transactions_status_check
  check (status in ('pending', 'paid', 'expired', 'failed', 'review')) not valid;

create table if not exists public.payment_events (
  event_id bigint generated always as identity primary key,
  received_at timestamptz not null default now(),
  source text not null default 'mayar',
  event_name text,
  external_id text,
  token_valid boolean not null,
  outcome text not null,
  detail text,
  payload jsonb
);

create index if not exists payment_events_external_id_idx
  on public.payment_events (external_id);

create table if not exists public.payment_audit_logs (
  audit_id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  internal_ref uuid not null,
  user_id bigint,
  old_status text,
  new_status text not null,
  reason text not null
);

create index if not exists payment_audit_logs_internal_ref_idx
  on public.payment_audit_logs (internal_ref);

alter table public.payment_events enable row level security;
alter table public.payment_audit_logs enable row level security;

create or replace function public.reserve_generation_period(
  p_user_id bigint,
  p_total_soal integer,
  p_period_start timestamptz,
  p_max_generations integer
)
returns table (allowed boolean, used integer, reservation_id bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_used integer;
  v_log_id bigint;
begin
  perform pg_advisory_xact_lock(p_user_id);

  select count(*)::integer into v_used
  from public.generation_logs gl
  where gl.user_id = p_user_id
    and gl.created_at >= p_period_start;

  if v_used >= p_max_generations then
    return query select false, v_used, null::bigint;
    return;
  end if;

  insert into public.generation_logs (user_id, total_soal, created_at)
  values (p_user_id, p_total_soal, now())
  returning log_id into v_log_id;

  return query select true, v_used + 1, v_log_id;
end;
$$;

create or replace function public.activate_paid_transaction(
  p_internal_ref uuid,
  p_external_id text,
  p_amount integer,
  p_source text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.payment_transactions%rowtype;
  v_expired_at timestamptz;
  v_base timestamptz;
begin
  select * into t
  from public.payment_transactions
  where internal_ref = p_internal_ref
  for update;

  if not found then
    return 'not_found';
  end if;

  if t.status = 'paid' then
    return 'already_paid';
  end if;

  if t.status <> 'pending' then
    return 'not_pending';
  end if;

  if p_amount is distinct from t.amount then
    update public.payment_transactions
    set status = 'review', updated_at = now()
    where internal_ref = p_internal_ref;

    insert into public.payment_audit_logs (internal_ref, user_id, old_status, new_status, reason)
    values (p_internal_ref, t.user_id, 'pending', 'review', 'amount_mismatch via ' || p_source);

    return 'amount_mismatch';
  end if;

  select u.expired_at into v_expired_at
  from public.users u
  where u.user_id = t.user_id
  for update;

  v_base := case
    when v_expired_at is not null and v_expired_at > now() then v_expired_at
    else now()
  end;

  update public.users
  set subscription_status = t.plan_id,
      expired_at = v_base + interval '30 days',
      period_started_at = now()
  where user_id = t.user_id;

  update public.payment_transactions
  set status = 'paid',
      paid_at = now(),
      external_id = coalesce(external_id, p_external_id),
      updated_at = now()
  where internal_ref = p_internal_ref;

  insert into public.payment_audit_logs (internal_ref, user_id, old_status, new_status, reason)
  values (p_internal_ref, t.user_id, 'pending', 'paid', 'activated via ' || p_source);

  return 'activated';
end;
$$;

revoke execute on function public.reserve_generation_period(bigint, integer, timestamptz, integer) from public, anon, authenticated;
revoke execute on function public.activate_paid_transaction(uuid, text, integer, text) from public, anon, authenticated;

commit;
