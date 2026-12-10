begin;

alter table public.kuis
  add column if not exists mode_jawaban text not null default 'digital';

alter table public.kuis
  drop constraint if exists kuis_mode_jawaban_check;

alter table public.kuis
  add constraint kuis_mode_jawaban_check check (mode_jawaban in ('digital', 'kertas'));

commit;
