-- Jalankan SETELAH setup.sql (SQL Editor > Run, sekali saja)
create table public.kiriman_lagu (id uuid primary key, pemilik text not null);
create table public.saran_lagu (
  id uuid primary key default gen_random_uuid(),
  kiriman_id uuid not null references public.kiriman_lagu,
  pemilik text not null, pengirim text check (char_length(pengirim) <= 60),
  judul text not null check (char_length(judul) between 1 and 150),
  penyanyi text not null check (char_length(penyanyi) between 1 and 150),
  link text check (char_length(link) <= 500 and link ~* '^https?://'),
  album text check (char_length(album) <= 150),
  kategori text check (char_length(kategori) <= 40),
  status text not null default 'aktif' check (status in ('aktif','deleted')),
  tahap text not null default 'Baru' check (tahap in ('Baru','Dipertimbangkan','Ditambahkan','Ditolak')),
  dibuat timestamptz not null default now(), diubah timestamptz,
  dihapus timestamptz, dihapus_oleh text
);
create table public.riwayat_lagu (
  id bigint generated always as identity primary key,
  lagu_id uuid not null references public.saran_lagu,
  waktu timestamptz not null default now(), aksi text not null, oleh text not null, data jsonb not null
);

create function public.rapikan_lagu() returns trigger language plpgsql set search_path = '' as $$
begin
  new.judul := btrim(new.judul); new.penyanyi := btrim(new.penyanyi);
  new.link := nullif(btrim(new.link), ''); new.album := nullif(btrim(new.album), '');
  new.kategori := nullif(initcap(lower(regexp_replace(btrim(new.kategori), '\s+', ' ', 'g'))), '');
  if tg_op = 'UPDATE' then
    new.diubah := now();
    if new.status = 'deleted' and old.status <> 'deleted' then
      new.dihapus := now();
      new.dihapus_oleh := case when auth.uid() is null then 'pengirim' else 'admin' end;
    end if;
  end if;
  return new;
end $$;
create trigger rapikan before insert or update on public.saran_lagu for each row execute function public.rapikan_lagu();

create function public.catat_lagu() returns trigger language plpgsql security definer set search_path = '' as $$
declare a text := 'dikirim';
begin
  if tg_op = 'UPDATE' then
    a := case when new.status <> old.status then
      case new.status when 'deleted' then 'dihapus' else 'dipulihkan' end
      when new.tahap <> old.tahap then 'status: ' || new.tahap else 'diedit' end;
  end if;
  insert into public.riwayat_lagu (lagu_id, aksi, oleh, data)
  values (new.id, a, case when auth.uid() is null then 'pengirim' else 'admin' end, to_jsonb(new) - 'pemilik');
  return null;
end $$;
create trigger catat after insert or update on public.saran_lagu for each row execute function public.catat_lagu();

create function public.sidik(t text) returns text language plpgsql set search_path = '' as $$
begin
  if t is null or length(t) < 32 then raise exception 'kunci tidak sah'; end if;
  return encode(sha256(convert_to(t, 'UTF8')), 'hex');
end $$;

create function public.kirim_lagu(p_token text, p_batch uuid, p_nama text, p_lagu jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare p text := public.sidik(p_token);
begin
  if p_lagu is null or jsonb_typeof(p_lagu) <> 'array' or jsonb_array_length(p_lagu) not between 1 and 20
    then raise exception 'daftar lagu tidak sah'; end if;
  insert into public.kiriman_lagu values (p_batch, p) on conflict do nothing;
  if not found then -- sudah pernah tersimpan: jangan digandakan
    return exists (select 1 from public.kiriman_lagu where id = p_batch and pemilik = p);
  end if;
  insert into public.saran_lagu (kiriman_id, pemilik, pengirim, judul, penyanyi, link, album, kategori)
  select p_batch, p, nullif(btrim(p_nama), ''), x->>'judul', x->>'penyanyi', x->>'link', x->>'album', x->>'kategori'
  from jsonb_array_elements(p_lagu) x;
  return true;
end $$;

create function public.lagu_saya(p_token text) returns setof jsonb
language sql security definer set search_path = '' as
$$ select to_jsonb(s) - 'pemilik' from public.saran_lagu s
   where pemilik = public.sidik(p_token) and status = 'aktif' order by dibuat desc $$;

create function public.ubah_lagu(p_token text, p_id uuid, p_lagu jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.saran_lagu set judul = p_lagu->>'judul', penyanyi = p_lagu->>'penyanyi',
    link = p_lagu->>'link', album = p_lagu->>'album', kategori = p_lagu->>'kategori'
  where id = p_id and pemilik = public.sidik(p_token) and status = 'aktif';
  return found;
end $$;

create function public.hapus_lagu(p_token text, p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.saran_lagu set status = 'deleted'
  where id = p_id and pemilik = public.sidik(p_token) and status = 'aktif';
  return found;
end $$;

alter table public.kiriman_lagu enable row level security;
alter table public.saran_lagu enable row level security;
alter table public.riwayat_lagu enable row level security;
revoke all on public.kiriman_lagu, public.saran_lagu, public.riwayat_lagu from anon, authenticated;
grant select, update (status, tahap) on public.saran_lagu to authenticated;
grant select on public.riwayat_lagu to authenticated;
create policy baca on public.saran_lagu for select to authenticated using (public.is_admin());
create policy kelola on public.saran_lagu for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy baca on public.riwayat_lagu for select to authenticated using (public.is_admin());
grant execute on function public.kirim_lagu, public.lagu_saya, public.ubah_lagu, public.hapus_lagu to anon;
