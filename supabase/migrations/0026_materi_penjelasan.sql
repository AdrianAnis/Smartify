begin;

create table if not exists public.materi (
  materi_id      bigint generated always as identity primary key,
  public_id      uuid not null default gen_random_uuid() unique,
  guru_id        bigint not null references public.users (user_id) on delete cascade,
  kelas_id       bigint not null references public.kelas (kelas_id) on delete cascade,
  judul          varchar(150) not null check (char_length(btrim(judul)) between 1 and 150),
  nama_file      varchar(255),
  ukuran_bytes   integer check (ukuran_bytes between 1 and 10485760),
  teks_bersih    text not null check (char_length(teks_bersih) between 1 and 60000),
  teks_hash      char(64) not null check (teks_hash ~ '^[0-9a-f]{64}$'),
  topik          jsonb not null check (jsonb_typeof(topik) = 'array' and jsonb_array_length(topik) between 1 and 12),
  model          text,
  tokens_in      integer not null default 0 check (tokens_in >= 0),
  tokens_out     integer not null default 0 check (tokens_out >= 0),
  expires_at     timestamptz not null default (now() + interval '90 days'),
  created_at     timestamptz not null default now()
);
create index if not exists materi_kelas_created_idx on public.materi (kelas_id, created_at desc);
create index if not exists materi_guru_idx on public.materi (guru_id);
create index if not exists materi_expires_idx on public.materi (expires_at);

create table if not exists public.penjelasan_personal (
  penjelasan_id    bigint generated always as identity primary key,
  materi_id        bigint not null references public.materi (materi_id) on delete cascade,
  topik            varchar(150) not null,
  profil_key       text not null check (profil_key ~ '^[0-9a-f]{64}$'),
  konten           jsonb not null check (jsonb_typeof(konten) = 'object'),
  model            text not null,
  tokens_in        integer not null default 0 check (tokens_in >= 0),
  tokens_out       integer not null default 0 check (tokens_out >= 0),
  biaya_micro_idr  integer check (biaya_micro_idr >= 0),
  created_at       timestamptz not null default now(),
  unique (materi_id, topik, profil_key)
);

create table if not exists public.siswa_penjelasan (
  siswa_id       bigint not null references public.users (user_id) on delete cascade,
  penjelasan_id  bigint not null references public.penjelasan_personal (penjelasan_id) on delete cascade,
  kelas_id       bigint not null references public.kelas (kelas_id) on delete cascade,
  created_at     timestamptz not null default now(),
  primary key (siswa_id, penjelasan_id)
);
create index if not exists siswa_penjelasan_penjelasan_idx on public.siswa_penjelasan (penjelasan_id);

create table if not exists public.gambar_referensi (
  gambar_id      bigint generated always as identity primary key,
  penjelasan_id  bigint not null references public.penjelasan_personal (penjelasan_id) on delete cascade,
  gambar_url     text not null check (gambar_url ~ '^https://(upload|thumb)\.wikimedia\.org/'),
  sumber_url     text not null check (sumber_url ~ '^https://commons\.wikimedia\.org/'),
  judul_sumber   varchar(255) not null,
  penulis        varchar(255) not null,
  lisensi        varchar(100) not null,
  keterangan     varchar(500) not null,
  lebar          integer not null check (lebar between 1 and 4000),
  tinggi         integer not null check (tinggi between 1 and 4000),
  created_at     timestamptz not null default now()
);
create index if not exists gambar_referensi_penjelasan_idx on public.gambar_referensi (penjelasan_id);

alter table public.materi enable row level security;
alter table public.penjelasan_personal enable row level security;
alter table public.siswa_penjelasan enable row level security;
alter table public.gambar_referensi enable row level security;

revoke all on table public.materi from anon, authenticated;
revoke all on table public.penjelasan_personal from anon, authenticated;
revoke all on table public.siswa_penjelasan from anon, authenticated;
revoke all on table public.gambar_referensi from anon, authenticated;

create or replace function public.simpan_materi(
  p_guru_id bigint,
  p_kelas_id bigint,
  p_judul text,
  p_nama_file text,
  p_ukuran_bytes integer,
  p_teks text,
  p_teks_hash text,
  p_topik jsonb,
  p_model text,
  p_tokens_in integer,
  p_tokens_out integer,
  p_period_start timestamptz,
  p_batas integer
)
returns table (hasil text, materi_public_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_jumlah integer;
  v_public_id uuid;
begin
  perform 1 from public.kelas
  where kelas_id = p_kelas_id and guru_id = p_guru_id and not is_archived
  for update;
  if not found then
    return query select 'tidak_ditemukan'::text, null::uuid;
    return;
  end if;

  if p_batas is not null then
    select count(*) into v_jumlah from public.materi
    where kelas_id = p_kelas_id and created_at >= p_period_start;
    if v_jumlah >= p_batas then
      return query select 'batas_tercapai'::text, null::uuid;
      return;
    end if;
  end if;

  insert into public.materi (guru_id, kelas_id, judul, nama_file, ukuran_bytes, teks_bersih, teks_hash, topik, model, tokens_in, tokens_out)
  values (p_guru_id, p_kelas_id, btrim(p_judul), p_nama_file, p_ukuran_bytes, p_teks, p_teks_hash, p_topik, p_model, p_tokens_in, p_tokens_out)
  returning public_id into v_public_id;

  return query select 'disimpan'::text, v_public_id;
end;
$$;

revoke execute on function public.simpan_materi(bigint, bigint, text, text, integer, text, text, jsonb, text, integer, integer, timestamptz, integer)
  from public, anon, authenticated;
grant execute on function public.simpan_materi(bigint, bigint, text, text, integer, text, text, jsonb, text, integer, integer, timestamptz, integer)
  to service_role;

commit;

notify pgrst, 'reload schema';
