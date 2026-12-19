begin;

create table public.sesi_kuis (
  sesi_id bigint generated always as identity primary key,
  kuis_id bigint not null references public.kuis (kuis_id) on delete cascade,
  qr_token text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index sesi_kuis_kuis_id_idx on public.sesi_kuis (kuis_id);
create index sesi_kuis_qr_token_idx on public.sesi_kuis (qr_token);

create table public.peserta_kuis (
  peserta_id bigint generated always as identity primary key,
  kuis_id bigint not null references public.kuis (kuis_id) on delete cascade,
  sesi_id bigint not null references public.sesi_kuis (sesi_id) on delete cascade,
  nama text not null,
  session_token text not null unique,
  status text not null default 'menunggu' check (status in ('menunggu', 'mengerjakan', 'selesai')),
  tab_violations integer not null default 0,
  joined_at timestamptz not null default now(),
  submitted_at timestamptz
);

create index peserta_kuis_kuis_id_idx on public.peserta_kuis (kuis_id);
create index peserta_kuis_session_token_idx on public.peserta_kuis (session_token);
create unique index peserta_kuis_nama_kuis_id_udx on public.peserta_kuis (kuis_id, nama);

create table public.jawaban_siswa (
  jawaban_id bigint generated always as identity primary key,
  peserta_id bigint not null references public.peserta_kuis (peserta_id) on delete cascade,
  soal_id bigint not null references public.soal (soal_id) on delete cascade,
  kuis_id bigint not null references public.kuis (kuis_id) on delete cascade,
  jawaban_text text not null,
  saved_at timestamptz not null default now()
);

create unique index jawaban_siswa_peserta_soal_udx on public.jawaban_siswa (peserta_id, soal_id);
create index jawaban_siswa_peserta_id_idx on public.jawaban_siswa (peserta_id);
create index jawaban_siswa_kuis_id_idx on public.jawaban_siswa (kuis_id);

create table public.hasil_kuis (
  hasil_id bigint generated always as identity primary key,
  peserta_id bigint not null unique references public.peserta_kuis (peserta_id) on delete cascade,
  kuis_id bigint not null references public.kuis (kuis_id) on delete cascade,
  score numeric(5, 2) not null default 0,
  status_kelulusan text not null check (status_kelulusan in ('lulus', 'remedial')),
  score_per_question jsonb not null default '[]'::jsonb,
  grading_detail jsonb not null default '[]'::jsonb,
  graded_at timestamptz not null default now()
);

create index hasil_kuis_kuis_id_idx on public.hasil_kuis (kuis_id);

alter table public.kuis add column ai_insight jsonb;

alter table public.sesi_kuis enable row level security;
alter table public.peserta_kuis enable row level security;
alter table public.jawaban_siswa enable row level security;
alter table public.hasil_kuis enable row level security;

revoke all on table public.sesi_kuis, public.peserta_kuis, public.jawaban_siswa, public.hasil_kuis from anon, authenticated;

commit;
