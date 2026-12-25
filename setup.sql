-- Jalankan sekali di Supabase: SQL Editor > New query > Run
create table public.kiriman (
  id uuid primary key default gen_random_uuid(),
  fitur text not null check (char_length(fitur) between 1 and 60),
  nama text check (char_length(nama) <= 60),
  isi jsonb not null check (jsonb_typeof(isi) = 'object' and octet_length(isi::text) <= 10000),
  dibuat timestamptz not null default now(),
  dibaca boolean not null default false
);
create table public.admin (user_id uuid primary key references auth.users on delete cascade);
alter table public.kiriman enable row level security;
alter table public.admin enable row level security;

create function public.is_admin() returns boolean
language sql security definer set search_path = '' as
$$ select exists (select 1 from public.admin where user_id = auth.uid()) $$;

-- Pengunjung hanya boleh mengirim. Membaca, menandai, menghapus hanya admin.
revoke all on public.kiriman, public.admin from anon, authenticated;
grant insert (fitur, nama, isi) on public.kiriman to anon;
grant select, delete, update (dibaca) on public.kiriman to authenticated;

create policy kirim on public.kiriman for insert to anon with check (true);
create policy baca on public.kiriman for select to authenticated using (public.is_admin());
create policy tandai on public.kiriman for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy hapus on public.kiriman for delete to authenticated using (public.is_admin());

-- SETELAH membuat akunmu di Authentication > Users, ganti emailnya lalu jalankan:
-- insert into public.admin select id from auth.users where email = 'emailkamu@contoh.com';
