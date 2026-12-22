begin;

create or replace function pg_temp.harus_sama(aktual text, harapan text, label text) returns void
language plpgsql as $$
begin
  if aktual is distinct from harapan then
    raise exception 'GAGAL %: dapat %, harusnya %', label, aktual, harapan;
  end if;
end;
$$;

do $$
declare
  v_guru bigint;
  v_guru_lain bigint;
  v_siswa bigint;
  v_siswa2 bigint;
  v_kelas_hapus bigint;
  v_kuis bigint;
  v_kelas bigint;
  v_hasil text;
begin
  insert into users (email, nama, role) values ('uji-guru@example.invalid', 'Guru Uji', 'guru') returning user_id into v_guru;
  insert into users (email, nama, role) values ('uji-guru2@example.invalid', 'Guru Lain', 'guru') returning user_id into v_guru_lain;
  insert into users (email, nama, role) values ('uji-siswa@example.invalid', 'Siswa Uji', 'siswa') returning user_id into v_siswa;
  insert into users (email, nama, role) values ('uji-siswa2@example.invalid', 'Siswa Dua', 'siswa') returning user_id into v_siswa2;

  select hasil into v_hasil from buat_kelas(v_guru, 'XI IPA 1', 'SMA', 'Fisika', '2026/2027', 'UJKAB2', 50::smallint, 1);
  perform pg_temp.harus_sama(v_hasil, 'dibuat', 'guru membuat kelas');
  select kelas_id into v_kelas from kelas where kode_gabung = 'UJKAB2';

  select hasil into v_hasil from buat_kelas(v_guru, 'XI IPA 2', 'SMA', null, '2026/2027', 'UJKAB3', 50::smallint, 1);
  perform pg_temp.harus_sama(v_hasil, 'batas_tercapai', 'batas kelas paket');
  select hasil into v_hasil from buat_kelas(v_siswa, 'Kelas Siswa', 'SMA', null, '2026/2027', 'UJKAB4', 50::smallint, null);
  perform pg_temp.harus_sama(v_hasil, 'bukan_guru', 'siswa tidak bisa membuat kelas');
  select hasil into v_hasil from buat_kelas(v_guru_lain, 'Kembar', 'SMA', null, '2026/2027', 'UJKAB2', 50::smallint, null);
  perform pg_temp.harus_sama(v_hasil, 'kode_bentrok', 'kode unik');

  select hasil into v_hasil from atur_kapasitas_kelas(v_guru_lain, v_kelas, 1::smallint);
  perform pg_temp.harus_sama(v_hasil, 'tidak_ditemukan', 'guru lain tidak bisa ubah kapasitas');
  select hasil into v_hasil from atur_kapasitas_kelas(v_guru, v_kelas, 1::smallint);
  perform pg_temp.harus_sama(v_hasil, 'diubah', 'guru mengubah kapasitas');
  select hasil into v_hasil from gabung_kelas(v_siswa, ' ujkab2 ');
  perform pg_temp.harus_sama(v_hasil, 'menunggu', 'siswa mengirim permintaan dengan kode');
  select hasil into v_hasil from gabung_kelas(v_siswa, 'UJKAB2');
  perform pg_temp.harus_sama(v_hasil, 'sudah_menunggu', 'permintaan ganda');
  perform pg_temp.harus_sama(
    (select status from kelas_anggota where kelas_id = v_kelas and siswa_id = v_siswa), 'menunggu', 'permintaan tersimpan');
  select hasil into v_hasil from gabung_kelas(v_siswa2, 'UJKAB2');
  perform pg_temp.harus_sama(v_hasil, 'menunggu', 'siswa kedua mengirim permintaan');
  perform pg_temp.harus_sama(terima_permintaan(v_guru_lain, v_kelas, v_siswa), 'tidak_ditemukan', 'guru lain tidak bisa menerima');
  perform pg_temp.harus_sama(terima_permintaan(v_guru, v_kelas, v_siswa), 'diterima', 'guru menerima permintaan');
  perform pg_temp.harus_sama(terima_permintaan(v_guru, v_kelas, v_siswa), 'tidak_ditemukan', 'terima dua kali');
  perform pg_temp.harus_sama(terima_permintaan(v_guru, v_kelas, v_siswa2), 'penuh', 'terima dibatasi kapasitas');
  perform pg_temp.harus_sama(pulihkan_anggota(v_guru, v_kelas, v_siswa2), 'tidak_ditemukan', 'pulihkan tidak melewati permintaan');
  update kelas_anggota set status = 'ditolak' where kelas_id = v_kelas and siswa_id = v_siswa2;
  select hasil into v_hasil from gabung_kelas(v_siswa, 'UJKAB2');
  perform pg_temp.harus_sama(v_hasil, 'sudah_anggota', 'anggota aktif tidak meminta lagi');
  select hasil into v_hasil from gabung_kelas(v_siswa2, 'UJKAB2');
  perform pg_temp.harus_sama(v_hasil, 'penuh', 'kapasitas kelas');
  delete from kelas_anggota where kelas_id = v_kelas and siswa_id = v_siswa2;
  insert into kelas_anggota (kelas_id, siswa_id) values (v_kelas, v_siswa2);
  select hasil into v_hasil from atur_kapasitas_kelas(v_guru, v_kelas, 1::smallint);
  perform pg_temp.harus_sama(v_hasil, 'di_bawah_anggota', 'kapasitas tidak boleh di bawah anggota aktif');
  delete from kelas_anggota where kelas_id = v_kelas and siswa_id = v_siswa2;
  select hasil into v_hasil from gabung_kelas(v_guru, 'UJKAB2');
  perform pg_temp.harus_sama(v_hasil, 'bukan_siswa', 'guru tidak bisa bergabung');
  select hasil into v_hasil from gabung_kelas(v_siswa, 'ZZZZZZ');
  perform pg_temp.harus_sama(v_hasil, 'tidak_ditemukan', 'kode salah');

  update kelas_anggota set status = 'dikeluarkan' where kelas_id = v_kelas and siswa_id = v_siswa;
  select hasil into v_hasil from gabung_kelas(v_siswa, 'UJKAB2');
  perform pg_temp.harus_sama(v_hasil, 'perlu_undangan', 'dikeluarkan harus dipulihkan guru');

  perform pg_temp.harus_sama(pulihkan_anggota(v_guru_lain, v_kelas, v_siswa), 'tidak_ditemukan', 'guru lain tidak bisa memulihkan');
  perform pg_temp.harus_sama(pulihkan_anggota(v_guru, v_kelas, v_siswa), 'dipulihkan', 'guru memulihkan anggota');
  update kelas_anggota set status = 'keluar' where kelas_id = v_kelas and siswa_id = v_siswa;
  select hasil into v_hasil from gabung_kelas(v_siswa, 'UJKAB2');
  perform pg_temp.harus_sama(v_hasil, 'menunggu', 'keluar sendiri bisa meminta lagi');
  perform pg_temp.harus_sama(terima_permintaan(v_guru, v_kelas, v_siswa), 'diterima', 'guru menerima permintaan ulang');

  perform pg_temp.harus_sama(atur_arsip_kelas(v_guru_lain, v_kelas, true, null), 'tidak_ditemukan', 'guru lain tidak bisa mengarsipkan');
  perform pg_temp.harus_sama(atur_arsip_kelas(v_guru, v_kelas, true, 1), 'diubah', 'arsipkan kelas');
  select hasil into v_hasil from gabung_kelas(v_siswa2, 'UJKAB2');
  perform pg_temp.harus_sama(v_hasil, 'diarsipkan', 'kelas arsip menolak anggota');
  perform pg_temp.harus_sama(pulihkan_anggota(v_guru, v_kelas, v_siswa), 'diarsipkan', 'kelas arsip menolak pemulihan');

  perform buat_kelas(v_guru, 'XI IPA 3', 'SMA', null, '2026/2027', 'UJKAB5', 50::smallint, 1);
  perform pg_temp.harus_sama(atur_arsip_kelas(v_guru, v_kelas, false, 1), 'batas_tercapai', 'buka arsip tetap dibatasi paket');

  begin
    insert into profil_belajar (siswa_id, hobi, profil_key)
    values (v_siswa, '{a,b,c,d,e,f}', repeat('a', 64));
    raise exception 'GAGAL lebih dari 5 hobi diterima';
  exception when check_violation then null;
  end;

  begin
    insert into profil_belajar (siswa_id, mapel_favorit, profil_key)
    values (v_siswa, '{a,b,c,d}', repeat('a', 64));
    raise exception 'GAGAL lebih dari 3 pelajaran favorit diterima';
  exception when check_violation then null;
  end;

  insert into profil_belajar (siswa_id, hobi, mapel_favorit, tentang_diri, profil_key)
  values (v_siswa, '{musik}', '{Matematika}', 'Ingin jadi perawat', repeat('a', 64));

  begin
    insert into kelas (guru_id, nama, jenjang, tahun_ajaran, kode_gabung, max_siswa)
    values (v_guru, 'Besar', 'SMA', '2026/2027', 'UJKAB6', 51);
    raise exception 'GAGAL kelas lebih dari 50 siswa diterima';
  exception when check_violation then null;
  end;

  perform 1 from rekap_kelas where kelas_id = v_kelas;

  select kelas_id into v_kelas_hapus from kelas where kode_gabung = 'UJKAB5';
  insert into kuis (guru_id, judul, jenis_soal, tingkat_kesulitan, durasi_menit, kode_kuis, status, kelas_id)
  values (v_guru, 'Kuis Uji', 'pilihan_ganda', 'easy', 10, 'UJKQ01', 'ongoing', v_kelas_hapus)
  returning kuis_id into v_kuis;
  insert into kelas_anggota (kelas_id, siswa_id) values (v_kelas_hapus, v_siswa2);
  perform pg_temp.harus_sama(hapus_kelas(v_guru_lain, v_kelas_hapus), 'tidak_ditemukan', 'guru lain tidak bisa menghapus');
  perform pg_temp.harus_sama(hapus_kelas(v_guru, v_kelas_hapus), 'kuis_berjalan', 'kuis berjalan menahan hapus');
  update kuis set status = 'published' where kuis_id = v_kuis;
  perform pg_temp.harus_sama(hapus_kelas(v_guru, v_kelas_hapus), 'dihapus', 'guru menghapus kelas');
  perform pg_temp.harus_sama((select count(*) from kelas_anggota where kelas_id = v_kelas_hapus)::text, '0', 'anggota ikut terhapus');
  perform pg_temp.harus_sama((select coalesce(kelas_id::text, 'kosong') from kuis where kuis_id = v_kuis), 'kosong', 'kuis tetap ada tanpa kelas');
end;
$$;

do $$
declare
  v_guru bigint;
  v_guru_lain bigint;
  v_siswa bigint;
  v_kelas bigint;
  v_materi bigint;
  v_penjelasan bigint;
  v_hasil text;
  v_kunci text := repeat('a', 64);
  v_hash text := repeat('b', 64);
  v_topik jsonb := '[{"judul":"Topik satu","ringkasan":"Ringkasan topik."}]';
begin
  insert into users (email, nama, role) values ('uji-materi-guru@example.invalid', 'Guru Materi', 'guru') returning user_id into v_guru;
  insert into users (email, nama, role) values ('uji-materi-guru2@example.invalid', 'Guru Lain', 'guru') returning user_id into v_guru_lain;
  insert into users (email, nama, role) values ('uji-materi-siswa@example.invalid', 'Siswa Materi', 'siswa') returning user_id into v_siswa;
  select hasil into v_hasil from buat_kelas(v_guru, 'XII IPS 1', 'SMA', 'Ekonomi', '2026/2027', 'UJKAB5', 50::smallint, null);
  perform pg_temp.harus_sama(v_hasil, 'dibuat', 'kelas untuk materi');
  select kelas_id into v_kelas from kelas where kode_gabung = 'UJKAB5';

  select hasil into v_hasil from simpan_materi(v_guru_lain, v_kelas, 'Materi', 'a.pdf', 100, 'teks', v_hash, v_topik, 'm', 1, 1, now() - interval '1 day', 1);
  perform pg_temp.harus_sama(v_hasil, 'tidak_ditemukan', 'guru lain tidak bisa mengunggah materi');
  select hasil into v_hasil from simpan_materi(v_guru, v_kelas, 'Materi', 'a.pdf', 100, 'teks', v_hash, v_topik, 'm', 1, 1, now() - interval '1 day', 1);
  perform pg_temp.harus_sama(v_hasil, 'disimpan', 'guru mengunggah materi');
  select hasil into v_hasil from simpan_materi(v_guru, v_kelas, 'Materi 2', 'b.pdf', 100, 'teks', v_hash, v_topik, 'm', 1, 1, now() - interval '1 day', 1);
  perform pg_temp.harus_sama(v_hasil, 'batas_tercapai', 'batas materi per kelas per periode');
  select hasil into v_hasil from simpan_materi(v_guru, v_kelas, 'Materi 2', 'b.pdf', 100, 'teks', v_hash, v_topik, 'm', 1, 1, now() + interval '1 minute', 1);
  perform pg_temp.harus_sama(v_hasil, 'disimpan', 'periode baru membuka kuota');
  perform pg_temp.harus_sama(
    (select (expires_at between now() + interval '89 days' and now() + interval '91 days')::text from materi where kelas_id = v_kelas limit 1),
    'true', 'teks materi disimpan 90 hari');

  begin
    insert into materi (guru_id, kelas_id, judul, teks_bersih, teks_hash, topik) values (v_guru, v_kelas, 'X', 'teks', v_hash, '[]');
    raise exception 'GAGAL materi tanpa topik diterima';
  exception when check_violation then null;
  end;

  select materi_id into v_materi from materi where kelas_id = v_kelas order by created_at limit 1;
  insert into penjelasan_personal (materi_id, topik, profil_key, konten, model)
  values (v_materi, 'Topik satu', v_kunci, '{}', 'm') returning penjelasan_id into v_penjelasan;
  begin
    insert into penjelasan_personal (materi_id, topik, profil_key, konten, model) values (v_materi, 'Topik satu', v_kunci, '{}', 'm');
    raise exception 'GAGAL penjelasan ganda per profil diterima';
  exception when unique_violation then null;
  end;
  begin
    insert into gambar_referensi (penjelasan_id, gambar_url, sumber_url, judul_sumber, penulis, lisensi, keterangan, lebar, tinggi)
    values (v_penjelasan, 'https://contoh.invalid/a.png', 'https://commons.wikimedia.org/wiki/File:A.png', 'A', 'B', 'CC0', 'K', 10, 10);
    raise exception 'GAGAL gambar dari domain lain diterima';
  exception when check_violation then null;
  end;
  insert into gambar_referensi (penjelasan_id, gambar_url, sumber_url, judul_sumber, penulis, lisensi, keterangan, lebar, tinggi)
  values (v_penjelasan, 'https://upload.wikimedia.org/wikipedia/commons/a/a.png', 'https://commons.wikimedia.org/wiki/File:A.png', 'A', 'B', 'CC0', 'K', 10, 10);
  insert into siswa_penjelasan (siswa_id, penjelasan_id, kelas_id) values (v_siswa, v_penjelasan, v_kelas);

  delete from materi where materi_id = v_materi;
  perform pg_temp.harus_sama((select count(*) from penjelasan_personal where penjelasan_id = v_penjelasan)::text, '0', 'penjelasan ikut terhapus');
  perform pg_temp.harus_sama((select count(*) from gambar_referensi where penjelasan_id = v_penjelasan)::text, '0', 'gambar ikut terhapus');
  perform pg_temp.harus_sama((select count(*) from siswa_penjelasan where penjelasan_id = v_penjelasan)::text, '0', 'riwayat baca ikut terhapus');
end;
$$;

do $$
declare
  v_role text;
  v_objek text;
begin
  foreach v_role in array array['anon', 'authenticated'] loop
    foreach v_objek in array array['kelas', 'kelas_anggota', 'profil_belajar', 'rekap_kelas', 'materi', 'penjelasan_personal', 'siswa_penjelasan', 'gambar_referensi'] loop
      if has_table_privilege(v_role, 'public.' || v_objek, 'select')
        or has_table_privilege(v_role, 'public.' || v_objek, 'insert')
        or has_table_privilege(v_role, 'public.' || v_objek, 'update')
        or has_table_privilege(v_role, 'public.' || v_objek, 'delete') then
        raise exception 'GAGAL % masih punya akses ke %', v_role, v_objek;
      end if;
    end loop;
    if has_function_privilege(v_role, 'public.gabung_kelas(bigint, text)', 'execute')
      or has_function_privilege(v_role, 'public.buat_kelas(bigint, text, text, text, text, text, smallint, integer)', 'execute')
      or has_function_privilege(v_role, 'public.pulihkan_anggota(bigint, bigint, bigint)', 'execute')
      or has_function_privilege(v_role, 'public.terima_permintaan(bigint, bigint, bigint)', 'execute')
      or has_function_privilege(v_role, 'public.hapus_kelas(bigint, bigint)', 'execute')
      or has_function_privilege(v_role, 'public.atur_arsip_kelas(bigint, bigint, boolean, integer)', 'execute')
      or has_function_privilege(v_role, 'public.atur_kapasitas_kelas(bigint, bigint, smallint)', 'execute')
      or has_function_privilege(v_role, 'public.simpan_materi(bigint, bigint, text, text, integer, text, text, jsonb, text, integer, integer, timestamptz, integer)', 'execute') then
      raise exception 'GAGAL % bisa menjalankan fungsi kelas', v_role;
    end if;
  end loop;

  if exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname in ('kelas', 'kelas_anggota', 'profil_belajar', 'materi', 'penjelasan_personal', 'siswa_penjelasan', 'gambar_referensi')
      and not c.relrowsecurity
  ) then
    raise exception 'GAGAL RLS belum aktif di tabel kelas';
  end if;

  if not exists (
    select 1 from pg_class where relname = 'rekap_kelas' and 'security_invoker=true' = any (reloptions)
  ) then
    raise exception 'GAGAL rekap_kelas belum memakai security_invoker';
  end if;

  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('buat_kelas', 'gabung_kelas', 'pulihkan_anggota', 'atur_arsip_kelas', 'atur_kapasitas_kelas', 'terima_permintaan', 'hapus_kelas', 'simpan_materi')
      and not (p.prosecdef and 'search_path=public' = any (p.proconfig))
  ) then
    raise exception 'GAGAL fungsi kelas tanpa security definer atau search_path';
  end if;
end;
$$;

select 'semua tes kelas, siswa, dan materi lolos' as hasil;

rollback;
