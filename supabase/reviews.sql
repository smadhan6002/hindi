-- Dasagriva: visitor reviews. Run ONCE: Supabase Dashboard > SQL Editor > New query > paste all > Run.
-- Safe to run again. Needs the main setup (schema.sql) to be run first.
--
-- How it is protected:
--  * The reviews table allows NO direct access from the website.
--  * Visitors can only (1) read PUBLISHED reviews and (2) add a new review. A new review is hidden
--    until the teacher publishes it. Text is length-limited, links are refused, and at most 10 new
--    reviews are accepted in any 10 minutes (stops spam floods).
--  * Publishing, pinning and deleting need the admin passkey, like the rest of the admin.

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

-- Public: add a review (goes live at once; the teacher can hide or delete later).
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
