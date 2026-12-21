# Dasagriva Hindi Institute website: how to host

React + Vite site. The public website is at `/` and the teacher admin at `/admin`.
It stores its data in Supabase (already set up), so hosting is just a static site.

## 1. Environment variables (set these on the hosting service)

    VITE_SUPABASE_URL=https://jrdrrmntgfdjfjcndxga.supabase.co
    VITE_SUPABASE_ANON_KEY=sb_publishable_CeufgrZeAQDzGemKKn6NSQ_ZNPlyQtF

Both are public keys meant for browsers. Never put a Supabase service_role or secret key in this project.

## 2. Build settings

- Install: `npm install`
- Build command: `npm run build`
- Output directory: `dist`
- Node 20 or newer

## 3. Page routing (so /admin works on refresh)

- Vercel: `vercel.json` is included.
- Netlify / Cloudflare Pages: `public/_redirects` is included.
- Cloudflare Workers (static assets): delete `public/_redirects` first; set `assets.not_found_handling` to `single-page-application` instead.

## 4. After deploying

- Open the site and `/admin`. The admin passkey is set by the owner (change the default 12345 in admin settings).
- If the passkey is forgotten, the Supabase owner runs the reset line at the bottom of `supabase/schema.sql` in the SQL editor.
- Add a custom domain in the host's dashboard if the client has one.

## Database (already done, only if rebuilding)

Run `supabase/schema.sql` once in the Supabase SQL editor of a new project. It creates all tables, functions, photo storage and reviews.
