begin;

alter table public.kelas
  add column if not exists tema_warna text,
  add column if not exists tema_motif text;

alter table public.kelas drop constraint if exists kelas_tema_warna_check;
alter table public.kelas add constraint kelas_tema_warna_check
  check (tema_warna is null or tema_warna in ('biru', 'hijau', 'nila', 'bata', 'jingga', 'teal', 'magenta', 'slate', 'coklat'));

alter table public.kelas drop constraint if exists kelas_tema_motif_check;
alter table public.kelas add constraint kelas_tema_motif_check
  check (tema_motif is null or tema_motif in ('angka', 'atom', 'molekul', 'heliks', 'huruf', 'tiang', 'globe', 'grafik', 'nada', 'lintasan', 'kode', 'pola'));

commit;

notify pgrst, 'reload schema';
