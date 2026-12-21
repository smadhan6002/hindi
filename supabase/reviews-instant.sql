-- Run once in Supabase SQL editor: new website reviews go live immediately.
-- The teacher can still pin, hide or delete them in Admin > Reviews.
alter table public.reviews alter column status set default 'published';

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
