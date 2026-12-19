create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table users (
  user_id             bigint generated always as identity primary key,
  email               text not null unique,
  password_hash       text not null,
  nama                text not null,
  role                text not null default 'guru' check (role in ('guru', 'admin')),
  avatar_url          text,
  subscription_status text not null default 'free' check (subscription_status in ('free', 'premium')),
  expired_at          timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create trigger users_set_updated_at
  before update on users
  for each row execute function set_updated_at();

create table temporary_registrations (
  id            bigint generated always as identity primary key,
  email         text not null unique,
  password_hash text not null,
  nama          text not null,
  expires_at    timestamptz not null,
  created_at    timestamptz not null default now()
);

create table email_verifications (
  id         bigint generated always as identity primary key,
  email      text not null,
  code       char(6) not null,
  expires_at timestamptz not null,
  is_used    boolean not null default false,
  created_at timestamptz not null default now()
);

create index email_verifications_email_idx on email_verifications (email, created_at desc);

create table user_sessions (
  id         bigint generated always as identity primary key,
  user_id    bigint not null references users (user_id) on delete cascade,
  token      text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index user_sessions_user_id_idx on user_sessions (user_id);
create index user_sessions_token_idx on user_sessions (token);

create table password_reset_tokens (
  id         bigint generated always as identity primary key,
  user_id    bigint not null references users (user_id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index password_reset_tokens_user_id_idx on password_reset_tokens (user_id);

create table kuis (
  kuis_id           bigint generated always as identity primary key,
  guru_id           bigint not null references users (user_id) on delete cascade,
  judul             text not null,
  deskripsi         text,
  jenis_soal        text not null,
  tingkat_kesulitan text not null,
  durasi_menit      integer not null check (durasi_menit > 0),
  kkm               integer not null default 70 check (kkm between 0 and 100),
  jumlah_pilgan     integer not null default 0,
  jumlah_uraian     integer not null default 0,
  total_soal        integer not null default 0,
  status            text not null default 'draft'
                      check (status in ('draft', 'published', 'waiting', 'ongoing', 'selesai')),
  kode_kuis         char(6) not null unique,
  waktu_mulai_sesi  timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index kuis_guru_id_created_at_idx on kuis (guru_id, created_at desc);

create trigger kuis_set_updated_at
  before update on kuis
  for each row execute function set_updated_at();

create table soal (
  soal_id      bigint generated always as identity primary key,
  kuis_id      bigint not null references kuis (kuis_id) on delete cascade,
  teks_soal    text not null,
  tipe_soal    text not null check (tipe_soal in ('pilihan_ganda', 'isian_singkat', 'uraian')),
  poin         integer not null default 10,
  urutan       integer not null,
  topik        text not null,
  concept_tags text[] not null default '{}',
  created_at   timestamptz not null default now()
);

create index soal_kuis_id_urutan_idx on soal (kuis_id, urutan);

create table pilihan_jawaban (
  pilihan_id   bigint generated always as identity primary key,
  soal_id      bigint not null references soal (soal_id) on delete cascade,
  teks_pilihan text not null,
  is_benar     boolean not null default false,
  urutan       integer not null
);

create index pilihan_jawaban_soal_id_idx on pilihan_jawaban (soal_id, urutan);

create table kunci_jawaban (
  kunci_id     bigint generated always as identity primary key,
  soal_id      bigint not null unique references soal (soal_id) on delete cascade,
  jawaban_text text not null,
  kata_kunci   text[] not null default '{}'
);

create table dokumen (
  dokumen_id   bigint generated always as identity primary key,
  kuis_id      bigint not null references kuis (kuis_id) on delete cascade,
  nama_file    text not null,
  ukuran_bytes integer,
  mime_type    text not null default 'application/pdf',
  storage_path text,
  created_at   timestamptz not null default now()
);

create index dokumen_kuis_id_idx on dokumen (kuis_id);

alter table users                   enable row level security;
alter table temporary_registrations enable row level security;
alter table email_verifications     enable row level security;
alter table user_sessions           enable row level security;
alter table password_reset_tokens   enable row level security;
alter table kuis                    enable row level security;
alter table soal                    enable row level security;
alter table pilihan_jawaban         enable row level security;
alter table kunci_jawaban           enable row level security;
alter table dokumen                 enable row level security;
