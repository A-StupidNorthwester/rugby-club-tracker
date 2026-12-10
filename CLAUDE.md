# Rugby Club Tracker – project rules

- Tech: plain HTML, CSS and JavaScript only (`index.html`, `styles.css`, `app.js`). No frameworks, no build step.
- Must run by opening `index.html` locally and also work as a Claude artifact.
- For the project plan and next tasks, read PLAN.md. Keep PLAN.md up to date when features change.
- Keep the localStorage key `rugbyTracker.v1` and existing ids, so saved data still loads.
- Every page has a footer that says "Made for MIS325, Washington State University."
- Support light and dark themes, and phones (≤600 px) as well as laptops.
- Database: Supabase. Schema lives in `supabase/schema.sql`; when it changes, tell me to re-run it in the SQL Editor.
- Keys live only in `.env.local` (laptop) and Vercel Environment Variables. Never commit `.env.local` or `config.js`.
- Hosting: Vercel builds with `node build.mjs` into `dist/` (see vercel.json). Commit and push after every cycle.
- I'm new to coding: explain technical terms the first time you use them.
