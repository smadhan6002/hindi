# Update for dasagrivahindiinstitute.online

Please deploy this today. The database is ALREADY updated (the review SQL has been run), so do not run any SQL.
Until you deploy, the live admin cannot approve reviews.

1. Replace your project files with this folder.
2. Keep the same two environment variables:
   VITE_SUPABASE_URL=https://jrdrrmntgfdjfjcndxga.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_CeufgrZeAQDzGemKKn6NSQ_ZNPlyQtF
3. npm install, npm run build, deploy the `dist` folder (on Vercel: push or `vercel --prod`).

What this adds to the live site: a new Dashboard page for bills (collected, pending, month history, download),
a fix for invoice cards cut off on phones, review approval (Pending / Approved / Deleted), student address and joining date,
Active/Inactive filter, and Reviews moved second in the admin menu.
