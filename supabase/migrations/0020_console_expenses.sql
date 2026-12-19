begin;

create table if not exists public.console_team_members (
  member_id integer generated always as identity primary key,
  nama text not null unique check (length(btrim(nama)) between 1 and 60),
  created_at timestamptz not null default now()
);

insert into public.console_team_members (nama)
values ('Rian'), ('Alvin'), ('Rafi')
on conflict (nama) do nothing;

create table if not exists public.console_expenses (
  expense_id bigint generated always as identity primary key,
  tanggal date not null,
  member_id integer not null references public.console_team_members (member_id),
  kategori text not null
    check (kategori in ('api_ai', 'server', 'domain', 'tools', 'marketing', 'lainnya')),
  keterangan text not null check (length(btrim(keterangan)) between 3 and 200),
  mata_uang text not null check (mata_uang in ('IDR', 'USD')),
  jumlah numeric(14, 2) not null check (jumlah > 0),
  dicatat_oleh bigint not null,
  dicatat_email text not null,
  created_at timestamptz not null default now(),
  dibatalkan_at timestamptz,
  dibatalkan_oleh bigint,
  alasan_batal text,
  check ((dibatalkan_at is null) = (dibatalkan_oleh is null) and (dibatalkan_at is null) = (alasan_batal is null))
);

create index if not exists console_expenses_tanggal_idx
  on public.console_expenses (tanggal desc, expense_id desc);

alter table public.console_team_members enable row level security;
alter table public.console_expenses enable row level security;

revoke all on table public.console_team_members from anon, authenticated;
revoke all on table public.console_expenses from anon, authenticated;
revoke insert, update, delete, truncate on table public.console_team_members from service_role;
revoke insert, update, delete, truncate on table public.console_expenses from service_role;

alter table public.console_audit_logs drop constraint if exists console_audit_logs_action_check;
alter table public.console_audit_logs add constraint console_audit_logs_action_check
  check (action in (
    'ubah_paket', 'ubah_tipe_akun', 'login_berhasil', 'login_gagal', 'logout',
    'catat_pengeluaran', 'batal_pengeluaran'
  ));

create or replace function public.console_require_admin(p_admin_id bigint)
returns public.users
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.users%rowtype;
begin
  select * into v_admin from public.users where user_id = p_admin_id;
  if not found or v_admin.tipe_akun <> 'admin_smartify' then
    raise exception 'Hanya admin Smartify yang bisa melakukan ini' using errcode = '42501';
  end if;
  return v_admin;
end;
$$;

revoke execute on function public.console_require_admin(bigint) from public, anon, authenticated, service_role;

create or replace function public.console_add_expense(
  p_admin_id bigint,
  p_tanggal date,
  p_member_id integer,
  p_kategori text,
  p_keterangan text,
  p_mata_uang text,
  p_jumlah numeric,
  p_ip text
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.users%rowtype;
  v_member public.console_team_members%rowtype;
  v_id bigint;
begin
  v_admin := public.console_require_admin(p_admin_id);

  if p_tanggal is null or p_tanggal < date '2024-01-01' or p_tanggal > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Tanggal tidak boleh di masa depan' using errcode = '22023';
  end if;

  select * into v_member from public.console_team_members where member_id = p_member_id;
  if not found then
    raise exception 'Anggota tim tidak dikenal' using errcode = '22023';
  end if;

  if p_kategori is null or p_kategori not in ('api_ai', 'server', 'domain', 'tools', 'marketing', 'lainnya') then
    raise exception 'Kategori tidak dikenal' using errcode = '22023';
  end if;

  if p_keterangan is null or length(btrim(p_keterangan)) not between 3 and 200 then
    raise exception 'Keterangan wajib diisi, 3 sampai 200 karakter' using errcode = '22023';
  end if;

  if p_mata_uang is null or p_mata_uang not in ('IDR', 'USD') then
    raise exception 'Mata uang tidak dikenal' using errcode = '22023';
  end if;

  if p_jumlah is null or p_jumlah <= 0 or p_jumlah >= 1000000000000 then
    raise exception 'Jumlah tidak valid' using errcode = '22023';
  end if;

  if (p_mata_uang = 'IDR' and p_jumlah <> trunc(p_jumlah)) or p_jumlah <> round(p_jumlah, 2) then
    raise exception 'Jumlah rupiah tidak boleh desimal dan dolar maksimal dua angka di belakang koma' using errcode = '22023';
  end if;

  insert into public.console_expenses (
    tanggal, member_id, kategori, keterangan, mata_uang, jumlah, dicatat_oleh, dicatat_email
  )
  values (
    p_tanggal, p_member_id, p_kategori, btrim(p_keterangan), p_mata_uang, p_jumlah, v_admin.user_id, v_admin.email
  )
  returning expense_id into v_id;

  insert into public.console_audit_logs (admin_user_id, admin_email, action, new_value, ip)
  values (
    v_admin.user_id,
    v_admin.email,
    'catat_pengeluaran',
    jsonb_build_object(
      'expense_id', v_id,
      'tanggal', p_tanggal,
      'dibayar_oleh', v_member.nama,
      'kategori', p_kategori,
      'keterangan', btrim(p_keterangan),
      'mata_uang', p_mata_uang,
      'jumlah', p_jumlah
    ),
    p_ip
  );

  return v_id;
end;
$$;

create or replace function public.console_void_expense(
  p_admin_id bigint,
  p_expense_id bigint,
  p_reason text,
  p_ip text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.users%rowtype;
  v_expense public.console_expenses%rowtype;
  v_member_nama text;
begin
  v_admin := public.console_require_admin(p_admin_id);

  if p_reason is null or length(btrim(p_reason)) not between 10 and 500 then
    raise exception 'Alasan wajib diisi, minimal 10 karakter' using errcode = '22023';
  end if;

  select * into v_expense from public.console_expenses where expense_id = p_expense_id for update;
  if not found then
    raise exception 'Pengeluaran tidak ditemukan' using errcode = 'P0002';
  end if;

  if v_expense.dibatalkan_at is not null then
    raise exception 'Pengeluaran ini sudah dibatalkan' using errcode = '22023';
  end if;

  select nama into v_member_nama from public.console_team_members where member_id = v_expense.member_id;

  update public.console_expenses
  set dibatalkan_at = now(),
      dibatalkan_oleh = v_admin.user_id,
      alasan_batal = btrim(p_reason)
  where expense_id = p_expense_id;

  insert into public.console_audit_logs (admin_user_id, admin_email, action, old_value, reason, ip)
  values (
    v_admin.user_id,
    v_admin.email,
    'batal_pengeluaran',
    jsonb_build_object(
      'expense_id', v_expense.expense_id,
      'tanggal', v_expense.tanggal,
      'dibayar_oleh', v_member_nama,
      'kategori', v_expense.kategori,
      'keterangan', v_expense.keterangan,
      'mata_uang', v_expense.mata_uang,
      'jumlah', v_expense.jumlah
    ),
    btrim(p_reason),
    p_ip
  );
end;
$$;

revoke execute on function public.console_add_expense(bigint, date, integer, text, text, text, numeric, text)
  from public, anon, authenticated;
grant execute on function public.console_add_expense(bigint, date, integer, text, text, text, numeric, text)
  to service_role;

revoke execute on function public.console_void_expense(bigint, bigint, text, text)
  from public, anon, authenticated;
grant execute on function public.console_void_expense(bigint, bigint, text, text)
  to service_role;

commit;
