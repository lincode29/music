-- Uji aturan database. Aman: semua data uji dibatalkan di akhir (rollback).
begin;
set local role anon;
do $$
declare a text := repeat('a',40); b text := repeat('b',40); k uuid := gen_random_uuid(); i uuid;
  l jsonb := '[{"judul":"Uji","penyanyi":"Uji","kategori":" fokus   BELAJAR "}]';
begin
  perform public.kirim_lagu(a, k, null, l); perform public.kirim_lagu(a, k, null, l);
  assert (select count(*) from public.lagu_saya(a)) = 1, 'kiriman ganda';
  select (x->>'id')::uuid into i from public.lagu_saya(a) x;
  assert (select x->>'kategori' from public.lagu_saya(a) x) = 'Fokus Belajar', 'kategori';
  assert not public.hapus_lagu(b, i), 'orang lain bisa hapus';
  assert not public.ubah_lagu(b, i, '{"judul":"x","penyanyi":"x"}'), 'orang lain bisa edit';
  assert public.hapus_lagu(a, i), 'pemilik gagal hapus';
  assert (select count(*) from public.lagu_saya(a)) = 0, 'masih tampil';
  begin perform 1 from public.saran_lagu; raise exception 'anon bisa membaca tabel';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
select 'Semua uji lolos' as hasil;
