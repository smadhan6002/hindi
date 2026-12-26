-- Dasagriva Hindi Institute: safe, non-destructive migration for Admin-Approved Review Management.
-- Run ONCE in Supabase Dashboard > SQL Editor for project jrdrrmntgfdjfjcndxga.
-- Safe to run again (idempotent). Preserves all existing reviews, student records, tables, and RLS policies.

-- 1. Drop old status check constraint safely, migrate legacy status values, enforce ('pending', 'approved', 'deleted'),
--    and set default status for new submissions to 'pending'.
do $$
declare cname text;
begin
  select conname into cname
  from pg_constraint
  where conrelid = 'public.reviews'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%status%';
  if cname is not null then
    execute format('alter table public.reviews drop constraint %I', cname);
  end if;
end $$;

update public.reviews
set status = case
  when status = 'published' then 'approved'
  when status = 'rejected' then 'deleted'
  else status
end
where status in ('published', 'rejected');

alter table public.reviews
  add constraint reviews_status_check check (status in ('pending', 'approved', 'deleted'));

alter table public.reviews
  alter column status set default 'pending';

create index if not exists reviews_status_pinned_created_idx
  on public.reviews (status, pinned desc, created_at desc);

-- Confirm direct table access remains disabled for public clients (RLS enforced).
alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;

-- 2. Public read RPC: fetch ONLY approved reviews (pending and deleted reviews are never returned).
create or replace function public.reviews_public() returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'name', r.name,
        'role', r.role,
        'body', r.body,
        'pinned', r.pinned,
        'at', r.created_at
      )
      order by r.pinned desc, r.created_at desc
    ),
    '[]'::jsonb
  )
  from (
    select id, name, role, body, pinned, created_at
    from public.reviews
    where status = 'approved'
    order by pinned desc, created_at desc
    limit 100
  ) r
$$;

-- 3. Public review submission RPC: force new visitor reviews to status = 'pending'.
create or replace function public.reviews_add(p_name text, p_role text, p_body text) returns void
language plpgsql security definer set search_path = public as $$
declare
  n text := btrim(coalesce(p_name, ''));
  r text := btrim(coalesce(p_role, ''));
  b text := btrim(coalesce(p_body, ''));
begin
  if char_length(b) < 10 or char_length(b) > 600 or char_length(n) > 60 or char_length(r) > 30 then
    raise exception 'bad_text';
  end if;
  if (b || ' ' || n || ' ' || r) ~* '(https?:|www\.|[a-z0-9-]+\.(com|in|net|org|xyz|link|ru|cn)\y)' then
    raise exception 'no_links';
  end if;
  if (select count(*) from public.reviews where created_at > now() - interval '10 minutes') >= 10 then
    raise exception 'too_many';
  end if;
  if (select count(*) from public.reviews where status in ('pending', 'approved')) >= 500 then
    raise exception 'too_many';
  end if;
  insert into public.reviews (name, role, body, status) values (n, r, b, 'pending');
end $$;

-- 4. Admin moderation RPC: allow 'pending', 'approved', or 'deleted' (passkey verified via app_verify).
create or replace function public.app_review_set(p text, rid uuid, st text, pin boolean) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.app_verify(p) then raise exception 'wrong_passkey'; end if;
  if st is not null and st not in ('pending', 'approved', 'deleted') then raise exception 'bad_status'; end if;
  update public.reviews
  set status = coalesce(st, status),
      pinned = case when st in ('pending', 'deleted') then false else coalesce(pin, pinned) end
  where id = rid;
end $$;

revoke all on function public.reviews_public(), public.reviews_add(text, text, text), public.app_review_set(text, uuid, text, boolean) from public;
grant execute on function public.reviews_public(), public.reviews_add(text, text, text), public.app_review_set(text, uuid, text, boolean) to anon, authenticated;
