begin;

alter table public.payment_transactions
  add column if not exists plan_code text,
  add column if not exists price_amount integer,
  add column if not exists service_fee integer;

update public.payment_transactions
set plan_code = plan_id || '_monthly'
where plan_code is null
  and plan_id in ('starter', 'pro');

alter table public.payment_transactions
  drop constraint if exists payment_transactions_plan_code_check;

alter table public.payment_transactions
  add constraint payment_transactions_plan_code_check
  check (plan_code is null or plan_code in ('starter_monthly', 'starter_weekly', 'pro_monthly', 'pro_weekly'));

create table if not exists public.subscription_periods (
  id bigint generated always as identity primary key,
  user_id bigint not null references public.users (user_id) on delete cascade,
  plan_code text not null
    check (plan_code in ('starter_monthly', 'starter_weekly', 'pro_monthly', 'pro_weekly', 'enterprise')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  payment_transaction_id uuid unique references public.payment_transactions (internal_ref) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at >= starts_at)
);

create index if not exists subscription_periods_user_idx
  on public.subscription_periods (user_id, ends_at desc);

create table if not exists public.subscription_reminders (
  reminder_id bigint generated always as identity primary key,
  period_id bigint not null unique references public.subscription_periods (id) on delete cascade,
  sent_at timestamptz not null default now()
);

alter table public.payment_transactions enable row level security;
alter table public.subscription_periods enable row level security;
alter table public.subscription_reminders enable row level security;

insert into public.subscription_periods (user_id, plan_code, starts_at, ends_at)
select
  u.user_id,
  case u.subscription_status
    when 'starter' then 'starter_monthly'
    when 'pro' then 'pro_monthly'
    else 'enterprise'
  end,
  u.expired_at - interval '30 days',
  u.expired_at
from public.users u
where u.subscription_status in ('starter', 'pro', 'enterprise')
  and u.expired_at is not null
  and u.expired_at > now()
  and not exists (select 1 from public.subscription_periods sp where sp.user_id = u.user_id);

drop function if exists public.activate_paid_transaction(uuid, text, integer, text);

create or replace function public.apply_subscription_purchase(
  p_internal_ref uuid,
  p_external_id text,
  p_amount integer,
  p_source text,
  p_plan_code text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_cut_active boolean,
  p_basis_active_id bigint,
  p_basis_last_end timestamptz
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.payment_transactions%rowtype;
  v_active_id bigint;
  v_last_end timestamptz;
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

  if p_amount is distinct from t.amount or t.plan_code is distinct from p_plan_code then
    update public.payment_transactions
    set status = 'review', updated_at = now()
    where internal_ref = p_internal_ref;

    insert into public.payment_audit_logs (internal_ref, user_id, old_status, new_status, reason)
    values (p_internal_ref, t.user_id, 'pending', 'review', 'amount_mismatch via ' || p_source);

    return 'amount_mismatch';
  end if;

  perform 1 from public.users where user_id = t.user_id for update;

  select sp.id into v_active_id
  from public.subscription_periods sp
  where sp.user_id = t.user_id
    and sp.starts_at <= now()
    and sp.ends_at > now()
  order by sp.ends_at desc
  limit 1;

  select max(sp.ends_at) into v_last_end
  from public.subscription_periods sp
  where sp.user_id = t.user_id
    and sp.ends_at > now();

  if v_active_id is distinct from p_basis_active_id or v_last_end is distinct from p_basis_last_end then
    return 'conflict';
  end if;

  if p_cut_active then
    update public.subscription_periods
    set ends_at = now()
    where user_id = t.user_id
      and starts_at <= now()
      and ends_at > now();

    update public.subscription_periods
    set ends_at = starts_at
    where user_id = t.user_id
      and starts_at > now();
  end if;

  insert into public.subscription_periods (user_id, plan_code, starts_at, ends_at, payment_transaction_id)
  values (t.user_id, p_plan_code, p_starts_at, p_ends_at, p_internal_ref);

  if p_starts_at <= now() then
    update public.users
    set subscription_status = split_part(p_plan_code, '_', 1),
        expired_at = p_ends_at,
        period_started_at = p_starts_at
    where user_id = t.user_id;
  end if;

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

revoke execute on function public.apply_subscription_purchase(uuid, text, integer, text, text, timestamptz, timestamptz, boolean, bigint, timestamptz)
  from public, anon, authenticated;
grant execute on function public.apply_subscription_purchase(uuid, text, integer, text, text, timestamptz, timestamptz, boolean, bigint, timestamptz)
  to service_role;

create or replace function public.activate_enterprise(p_user_id bigint, p_ends_at timestamptz)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id bigint;
begin
  if p_ends_at <= now() then
    raise exception 'ends_at harus di masa depan';
  end if;

  perform 1 from public.users where user_id = p_user_id for update;
  if not found then
    raise exception 'pengguna tidak ditemukan';
  end if;

  update public.subscription_periods
  set ends_at = now()
  where user_id = p_user_id and starts_at <= now() and ends_at > now();

  insert into public.subscription_periods (user_id, plan_code, starts_at, ends_at)
  values (p_user_id, 'enterprise', now(), p_ends_at)
  returning id into v_id;

  update public.users
  set subscription_status = 'enterprise', expired_at = p_ends_at, period_started_at = now()
  where user_id = p_user_id;

  return v_id;
end;
$$;

revoke execute on function public.activate_enterprise(bigint, timestamptz) from public, anon, authenticated;
grant execute on function public.activate_enterprise(bigint, timestamptz) to service_role;

commit;
