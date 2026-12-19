create table generation_logs (
  log_id     bigint generated always as identity primary key,
  user_id    bigint not null references users (user_id) on delete cascade,
  total_soal integer not null check (total_soal > 0),
  created_at timestamptz not null default now()
);

create index generation_logs_user_created_idx on generation_logs (user_id, created_at desc);

alter table generation_logs enable row level security;

insert into generation_logs (user_id, total_soal, created_at)
select guru_id, total_soal, created_at
from kuis
where created_at > now() - interval '24 hours' and total_soal > 0;
