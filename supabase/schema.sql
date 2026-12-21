-- Dasagriva Hindi Tuition: database setup (passkey version).
-- Run once: Supabase Dashboard > SQL Editor > New query > paste all > Run.
-- Safe to run again. The default passkey is 12345 (change it inside the admin page).
--
-- How it is protected: the data tables allow NO direct access from the website.
-- The only way in is through the app_* functions below, and each one checks the
-- passkey (stored hashed) before doing anything. Wrong guesses are throttled.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.app_config (
  id int primary key default 1 check (id = 1),
  pass_hash text not null
);
insert into public.app_config (id, pass_hash)
values (1, extensions.crypt('12345', extensions.gen_salt('bf')))
on conflict (id) do nothing;

create table if not exists public.app_fails (id bigserial primary key, at timestamptz not null default now());

do $$
declare t text;
begin
  foreach t in array array['settings','levels','students','slots','sessions','reminder_types','reminders'] loop
    execute format('create table if not exists public.%I (id text primary key, data jsonb not null, updated_at timestamptz not null default now())', t);
    -- upgrade from the earlier email-login version, if it was ever run
    execute format('drop policy if exists "owner full access" on public.%I', t);
    execute format('alter table public.%I drop column if exists user_id cascade', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

alter table public.app_config enable row level security;
alter table public.app_fails  enable row level security;
revoke all on public.app_config, public.app_fails from anon, authenticated;

-- Checks the passkey. Returns true/false. After 8 wrong tries in a minute it pauses everyone for a minute.
create or replace function public.app_verify(p text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare ok boolean; recent int;
begin
  select count(*) into recent from public.app_fails where at > now() - interval '1 minute';
  if recent >= 8 then raise exception 'too_many_attempts'; end if;
  select pass_hash = crypt(coalesce(p, ''), pass_hash) into ok from public.app_config where id = 1;
  if not coalesce(ok, false) then
    insert into public.app_fails default values;
    delete from public.app_fails where at < now() - interval '1 day';
    return false;
  end if;
  return true;
end $$;

create or replace function public.app_load(p text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.app_verify(p) then raise exception 'wrong_passkey'; end if;
  return jsonb_build_object(
    'settings',       coalesce((select data from public.settings where id = 'main'), 'null'::jsonb),
    'extra',          coalesce((select jsonb_object_agg(id, data) from public.settings where id <> 'main'), '{}'::jsonb),
    'levels',         coalesce((select jsonb_agg(data) from public.levels), '[]'::jsonb),
    'students',       coalesce((select jsonb_agg(data) from public.students), '[]'::jsonb),
    'slots',          coalesce((select jsonb_agg(data) from public.slots), '[]'::jsonb),
    'sessions',       coalesce((select jsonb_agg(data) from public.sessions), '[]'::jsonb),
    'reminder_types', coalesce((select jsonb_agg(data) from public.reminder_types), '[]'::jsonb),
    'reminders',      coalesce((select jsonb_agg(data) from public.reminders), '[]'::jsonb)
  );
end $$;

create or replace function public.app_upsert(p text, tbl text, rows jsonb) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.app_verify(p) then raise exception 'wrong_passkey'; end if;
  if tbl not in ('settings','levels','students','slots','sessions','reminder_types','reminders') then raise exception 'bad_table'; end if;
  execute format(
    'insert into public.%I (id, data, updated_at) select r->>''id'', r->''data'', now() from jsonb_array_elements($1) r
     on conflict (id) do update set data = excluded.data, updated_at = now()', tbl) using rows;
end $$;

create or replace function public.app_delete(p text, tbl text, ids text[]) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.app_verify(p) then raise exception 'wrong_passkey'; end if;
  if tbl not in ('settings','levels','students','slots','sessions','reminder_types','reminders') then raise exception 'bad_table'; end if;
  execute format('delete from public.%I where id = any($1)', tbl) using ids;
end $$;

create or replace function public.app_change_passkey(old_p text, new_p text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.app_verify(old_p) then raise exception 'wrong_passkey'; end if;
  if new_p !~ '^[0-9]{4,10}$' then raise exception 'bad_passkey_format'; end if;
  update public.app_config set pass_hash = crypt(new_p, gen_salt('bf')) where id = 1;
end $$;

revoke all on function public.app_verify(text), public.app_load(text), public.app_upsert(text, text, jsonb),
  public.app_delete(text, text, text[]), public.app_change_passkey(text, text) from public;
grant execute on function public.app_verify(text), public.app_load(text), public.app_upsert(text, text, jsonb),
  public.app_delete(text, text, text[]), public.app_change_passkey(text, text) to anon, authenticated;

-- ------------------------------------------------------------------
-- Website editor
-- ------------------------------------------------------------------

-- The public website reads the teacher's edits through this function (no passkey needed to READ).
-- Changing them still needs the passkey (app_upsert above).
create or replace function public.site_get() returns jsonb
language sql security definer set search_path = public as $$
  select data from public.settings where id = 'site'
$$;
revoke all on function public.site_get() from public;
grant execute on function public.site_get() to anon, authenticated;

-- Photo storage for the website. Public to view; photos are limited to 2 MB and image types.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-images', 'site-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Uploads are allowed only into the site/ folder of that bucket.
drop policy if exists "site images upload" on storage.objects;
create policy "site images upload" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'site-images' and name like 'site/%');

-- If the passkey is ever forgotten, run this line in the SQL editor to reset it to 12345:
-- update public.app_config set pass_hash = extensions.crypt('12345', extensions.gen_salt('bf')) where id = 1;

-- ------------------------------------------------------------------
-- Visitor reviews (same as reviews.sql)
-- ------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  role text not null default '',
  body text not null,
  status text not null default 'published' check (status in ('pending', 'published')),
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;

-- Public: only published reviews, pinned first, then newest.
create or replace function public.reviews_public() returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name, 'role', r.role,
                                               'body', r.body, 'pinned', r.pinned, 'at', r.created_at)
                            order by r.pinned desc, r.created_at desc), '[]'::jsonb)
  from (select * from public.reviews where status = 'published' order by pinned desc, created_at desc limit 100) r
$$;

-- Public: add a review (starts hidden).
create or replace function public.reviews_add(p_name text, p_role text, p_body text) returns void
language plpgsql security definer set search_path = public as $$
declare
  n text := btrim(coalesce(p_name, ''));
  r text := btrim(coalesce(p_role, ''));
  b text := btrim(coalesce(p_body, ''));
begin
  if char_length(b) < 10 or char_length(b) > 600 or char_length(n) > 60 or char_length(r) > 30 then raise exception 'bad_text'; end if;
  if (b || ' ' || n || ' ' || r) ~* '(https?:|www\.|[a-z0-9-]+\.(com|in|net|org|xyz|link|ru|cn)\y)' then raise exception 'no_links'; end if;
  if (select count(*) from public.reviews where created_at > now() - interval '10 minutes') >= 10 then raise exception 'too_many'; end if;
  if (select count(*) from public.reviews where status = 'published') >= 500 then raise exception 'too_many'; end if;
  insert into public.reviews (name, role, body, status) values (n, r, b, 'published');
end $$;

-- Admin (passkey): list everything, publish/hide/pin, delete.
create or replace function public.app_reviews(p text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.app_verify(p) then raise exception 'wrong_passkey'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'role', role, 'body', body,
                                                       'status', status, 'pinned', pinned, 'at', created_at) order by created_at desc)
                   from public.reviews), '[]'::jsonb);
end $$;

create or replace function public.app_review_set(p text, rid uuid, st text, pin boolean) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.app_verify(p) then raise exception 'wrong_passkey'; end if;
  if st is not null and st not in ('pending', 'published') then raise exception 'bad_status'; end if;
  update public.reviews set status = coalesce(st, status), pinned = coalesce(pin, pinned) where id = rid;
end $$;

create or replace function public.app_review_delete(p text, rid uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.app_verify(p) then raise exception 'wrong_passkey'; end if;
  delete from public.reviews where id = rid;
end $$;

revoke all on function public.reviews_public(), public.reviews_add(text, text, text),
  public.app_reviews(text), public.app_review_set(text, uuid, text, boolean), public.app_review_delete(text, uuid) from public;
grant execute on function public.reviews_public(), public.reviews_add(text, text, text),
  public.app_reviews(text), public.app_review_set(text, uuid, text, boolean), public.app_review_delete(text, uuid) to anon, authenticated;
