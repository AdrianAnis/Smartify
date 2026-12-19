alter table soal add column if not exists gambar_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gambar-soal', 'gambar-soal', true, 2097152, array['image/jpeg'])
on conflict (id) do nothing;
