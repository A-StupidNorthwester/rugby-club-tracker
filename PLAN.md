# Step 2 – Plan: Rugby Club Tracker

Live site: https://rugby-club-tracker.vercel.app · Code: https://github.com/A-StupidNorthwester/rugby-club-tracker

## Tech spec
- **Next.js** (React) app in `app/`, `components/`, `lib/`. Run locally with `npm run dev`.
- Hosted on Vercel from GitHub; data in Supabase (login + saved tracker per account).
- Data is saved in the browser (`localStorage`), with Copy / Import of a JSON backup.

## Screens (tabs, each has its own link: `#schedule`, `#goals`, `#squad`, `#standards`)
1. **My week** – Mon–Sun timetable, 6 am–11 pm. Colour-coded blocks for practice, match, class,
   work, study, gym. Team practices show on every player's week automatically.
   Clash warnings, weekly hours summary, and "Suggest gym sessions" that finds free slots.
2. **Fitness goals** – the player's position targets vs. their latest test results, progress bars,
   personal goals with deadlines, and a test log.
3. **Squad** (coach view) – every player with position, clashes, training hours, targets met.
   Add/remove players. Edit team practice and match times.
4. **Position standards** – editable target table for each position group.

## Edge cases
- Event ends before it starts → refuse, show a message.
- Overlapping events → shown side by side and flagged as a clash.
- No test logged yet → "No result yet" instead of a 0% bar.
- "Lower is better" metrics (sprints, Bronco) vs "higher is better" (squat, bench, chin-ups);
  body mass is a target **range**.
- No gym slot on match day or the day before (recovery).
- localStorage blocked → app still works, just doesn't save; a note tells the user.

## UX / design
- Rugby feel: pitch-green dominant colour, chalk-white, jersey-red accent; condensed sporty headings.
- Phone first: below 600 px the week grid becomes a day-by-day list with big times.
- 44 px tap targets, labelled form fields, keyboard focus visible, light + dark theme.

## Build in small loops
- [x] Loop 1: data model + sample squad + weekly schedule with add/edit/delete
- [x] Loop 2: clash detection + weekly hours + suggested gym slots
- [x] Loop 3: position standards + fitness goals + test log
- [x] Loop 4: squad/coach view + team practice editor + backup/import
- [x] Loop 5 (6-2-2 deck): Supabase login (email + password, no email confirmation) and saving each
      account's tracker online (`supabase/schema.sql`, table `tracker_data`, Row Level Security).
      Vercel hosting: `build.mjs` turns the env variables into `config.js` and builds `dist/`.
- [x] Loop 6 (Project Checklist deck): rebuilt in **Next.js** (required stack), footer "Made for MIS325",
      daily Vercel cron hitting `/api/keepalive` so the Supabase project isn't paused before 12/22.
      `build.mjs`, `index.html`, `app.js` replaced by `app/`, `components/`, `lib/`.
- [ ] Next: one shared squad that the coach and every player see (team + membership tables)
- [ ] Next: reminders/notifications before practice
