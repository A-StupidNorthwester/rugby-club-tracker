# Rugby Club Tracker – project rules

- Tech: Next.js (App Router, JavaScript) + Supabase + GitHub/Vercel. Run locally with `npm run dev` (http://localhost:3000).
- Screens are in `components/`, data rules in `lib/tracker.js`, the page in `app/page.js`, styles in `app/globals.css`.
- For the project plan and next tasks, read PLAN.md. Keep PLAN.md up to date when features change.
- Keep the localStorage key `rugbyTracker.v1` and the saved data shape, so existing accounts still load.
- Every page has a footer that says "Made for MIS325" (course requirement).
- `/api/keepalive` + the Vercel cron keep Supabase awake until grading (12/22).
- Support light and dark themes, and phones (≤600 px) as well as laptops.
- Database: Supabase. Schema lives in `supabase/schema.sql`; when it changes, tell me to re-run it in the SQL Editor.
- Keys live only in `.env.local` (laptop) and Vercel Environment Variables. Never commit `.env.local` or `config.js`.
- Hosting: Vercel builds the Next.js app from GitHub on every push. Commit and push after every cycle.
- I'm new to coding: explain technical terms the first time you use them.
