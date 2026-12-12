# SkillSwap

A skill-exchange platform for college students. React + Vite + Tailwind + Supabase (login, database, storage, live updates).

## Run it
    npm install
    npm run dev
Open the URL shown (usually http://localhost:5173).

You need a Supabase project first. Follow **GUIDE.md** from Part A (about 30 minutes). Copy `.env.example` to `.env` and fill it in.

## Database files (run in the Supabase SQL Editor, in this order)
1. `backend/supabase/schema.sql`
2. `backend/supabase/migration_002_meetings.sql`
3. `backend/supabase/migration_003_upgrade.sql`   (live updates, notifications, safety, time zones)
4. `backend/supabase/tests/verify_setup.sql`       (read-only check: every row should say PASS)

## Check that it works
- `npm test` runs the automated tests (no extra install needed).
- In the app: avatar menu > Help and Support > **Run setup check** tests your real Supabase project; **Test Google Meet** creates a real room; **Send myself a test notification** tests live notifications.
- A two-account checklist for everything else is in GUIDE.md, Part P.

## Folders
- `src/lib/`      logic with no screens: database calls (`api.js`), dates, Google Meet, matching, notifications
- `src/context/`  login (`AuthContext`) and live data (`AppContext`)
- `src/pages/`    one file per screen
- `tests/`        automated tests
