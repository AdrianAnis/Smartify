begin;

alter table public.kuis
  add column if not exists parent_kuis_id bigint references public.kuis (kuis_id) on delete set null;

create index if not exists kuis_parent_kuis_id_idx
  on public.kuis (parent_kuis_id)
  where parent_kuis_id is not null;

create table if not exists public.remedial_peserta (
  remedial_peserta_id bigint generated always as identity primary key,
  kuis_id bigint not null references public.kuis (kuis_id) on delete cascade,
  nama text not null check (char_length(nama) between 2 and 50),
  nama_normal text not null check (char_length(nama_normal) between 1 and 50),
  created_at timestamptz not null default now(),
  unique (kuis_id, nama_normal)
);

create table if not exists public.kisi_kisi (
  kisi_id bigint generated always as identity primary key,
  public_id uuid not null default gen_random_uuid() unique,
  kuis_id bigint not null references public.kuis (kuis_id) on delete cascade,
  format text not null check (format in ('per_soal', 'per_indikator')),
  indikator_per_topik smallint not null check (indikator_per_topik between 1 and 3),
  isi jsonb not null,
  dibuat_at timestamptz not null default now()
);

create index if not exists kisi_kisi_kuis_id_idx on public.kisi_kisi (kuis_id, dibuat_at desc);

create table if not exists public.pemeriksaan_kertas (
  pemeriksaan_id bigint generated always as identity primary key,
  public_id uuid not null default gen_random_uuid() unique,
  kuis_id bigint not null references public.kuis (kuis_id) on delete cascade,
  guru_id bigint not null references public.users (user_id) on delete cascade,
  status text not null default 'disiapkan'
    check (status in ('disiapkan', 'diproses', 'ditinjau', 'disimpan')),
  soal_dipilih bigint[] not null default '{}',
  daftar_siswa text[] not null default '{}' check (cardinality(daftar_siswa) <= 60),
  dibuat_at timestamptz not null default now(),
  diperbarui_at timestamptz not null default now(),
  disimpan_at timestamptz
);

create index if not exists pemeriksaan_kertas_kuis_id_idx on public.pemeriksaan_kertas (kuis_id, dibuat_at desc);
create index if not exists pemeriksaan_kertas_guru_id_idx on public.pemeriksaan_kertas (guru_id, status);

create table if not exists public.lembar_jawaban (
  lembar_id bigint generated always as identity primary key,
  public_id uuid not null default gen_random_uuid() unique,
  pemeriksaan_id bigint not null references public.pemeriksaan_kertas (pemeriksaan_id) on delete cascade,
  siswa_nama text check (char_length(siswa_nama) between 2 and 50),
  nama_terbaca text check (char_length(nama_terbaca) <= 100),
  storage_paths text[] not null default '{}' check (cardinality(storage_paths) <= 3),
  status text not null default 'menunggu'
    check (status in ('menunggu', 'diproses', 'selesai', 'gagal')),
  pesan_gagal text,
  diproses_at timestamptz,
  hapus_setelah timestamptz,
  dihapus_at timestamptz,
  dibuat_at timestamptz not null default now()
);

create index if not exists lembar_jawaban_pemeriksaan_id_idx on public.lembar_jawaban (pemeriksaan_id);
create index if not exists lembar_jawaban_hapus_setelah_idx
  on public.lembar_jawaban (hapus_setelah)
  where dihapus_at is null and hapus_setelah is not null;

create table if not exists public.lembar_nomor (
  lembar_nomor_id bigint generated always as identity primary key,
  lembar_id bigint not null references public.lembar_jawaban (lembar_id) on delete cascade,
  soal_id bigint not null references public.soal (soal_id) on delete cascade,
  nomor smallint not null check (nomor > 0),
  jawaban_terbaca text not null default '' check (char_length(jawaban_terbaca) <= 500),
  keyakinan numeric(3, 2) not null default 0 check (keyakinan between 0 and 1),
  status text not null check (status in ('benar', 'salah', 'perlu_dicek')),
  keterangan text not null default '' check (char_length(keterangan) <= 200),
  diubah_guru boolean not null default false,
  unique (lembar_id, soal_id)
);

create table if not exists public.persetujuan_pemrosesan (
  persetujuan_id bigint generated always as identity primary key,
  user_id bigint not null references public.users (user_id) on delete cascade,
  pemeriksaan_id bigint references public.pemeriksaan_kertas (pemeriksaan_id) on delete set null,
  waktu timestamptz not null default now(),
  versi_teks text not null
);

create index if not exists persetujuan_pemrosesan_user_id_idx on public.persetujuan_pemrosesan (user_id, waktu desc);

alter table public.remedial_peserta enable row level security;
alter table public.kisi_kisi enable row level security;
alter table public.pemeriksaan_kertas enable row level security;
alter table public.lembar_jawaban enable row level security;
alter table public.lembar_nomor enable row level security;
alter table public.persetujuan_pemrosesan enable row level security;

create or replace function public.reserve_paper_sheets(
  p_user_id bigint,
  p_pemeriksaan_id bigint,
  p_period_start timestamptz,
  p_max_sheets integer
)
returns table (allowed boolean, used integer, reserved integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_used integer;
  v_needed integer;
begin
  perform pg_advisory_xact_lock(p_user_id);

  select count(*)::integer into v_used
  from public.lembar_jawaban l
  join public.pemeriksaan_kertas p on p.pemeriksaan_id = l.pemeriksaan_id
  where p.guru_id = p_user_id
    and l.diproses_at >= p_period_start;

  select count(*)::integer into v_needed
  from public.lembar_jawaban l
  where l.pemeriksaan_id = p_pemeriksaan_id
    and l.diproses_at is null;

  if p_max_sheets is not null and v_used + v_needed > p_max_sheets then
    return query select false, v_used, 0;
    return;
  end if;

  update public.lembar_jawaban
  set diproses_at = coalesce(diproses_at, now()),
      status = 'diproses',
      pesan_gagal = null
  where pemeriksaan_id = p_pemeriksaan_id
    and status in ('menunggu', 'gagal');

  update public.pemeriksaan_kertas
  set status = 'diproses', diperbarui_at = now()
  where pemeriksaan_id = p_pemeriksaan_id;

  return query select true, v_used + v_needed, v_needed;
end;
$$;

revoke execute on function public.reserve_paper_sheets(bigint, bigint, timestamptz, integer) from public, anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lembar-jawaban', 'lembar-jawaban', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

commit;
