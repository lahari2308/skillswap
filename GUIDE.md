# SkillSwap: Setup Guide (Supabase + Google Meet)

Run the parts in order. A–I = first setup. J–L = small database/login settings. M = latest database update. N = Google Meet. O = real emails. P = test everything. Q = going public.

Supabase gives you, for free to start: a PostgreSQL database, login (Google / phone / email), file storage for photos and live chat.
Your website talks to it directly, so you do NOT need to write or host a server.

Folder map
- `backend/supabase/schema.sql`  -> the whole database (you paste it into Supabase once)
- `src/lib/supabaseClient.js`    -> connects the site to Supabase using your .env values
- `src/lib/api.js`               -> every database call
- `src/context/AuthContext.jsx`  -> login, logout, saving your profile
- `src/context/AppContext.jsx`   -> loads/saves requests, chats, sessions, posts, ratings

---------------------------------------------------------------------
## PART A. Create the Supabase project
1. Go to https://supabase.com and click Start your project. Sign in with GitHub or Google.
2. Click New project. Choose your organization (a default one exists).
3. Name: skillswap. Database password: click Generate and SAVE it somewhere safe (you rarely need it again).
4. Region: pick the closest to your users (for India, Mumbai / ap-south-1 if listed, else Singapore). Plan: Free.
5. Click Create new project and wait 1 to 3 minutes until the dashboard opens.

## PART B. Create the database
1. Left sidebar: SQL Editor -> New query.
2. Open `backend/supabase/schema.sql` in VS Code, select all (Ctrl+A), copy (Ctrl+C).
3. Paste into the Supabase query box and click Run.
4. You should see "Success. No rows returned". If you see an error, read the line it names, fix nothing, and send it to me.
5. Check: left sidebar Table Editor -> you should see profiles, skills, exchange_requests, messages, sessions, posts, post_likes, post_comments, groups, group_members, reviews, skill_progress. Storage -> a bucket called avatars.
(Run schema.sql only ONCE. Running it twice gives "already exists" errors. To start over: Project Settings -> General -> you can delete and recreate the project while it is empty.)

## PART C. Connect the website to Supabase
1. In Supabase: Project Settings (gear icon) -> API (newer dashboards may call it "API Keys").
2. Copy the Project URL (looks like https://abcdxyz.supabase.co).
3. Copy the anon public key (or "publishable key"). Either works. NEVER copy the service_role / secret key.
4. In VS Code, in the project root (next to package.json), create a file named exactly `.env` (copy `.env.example`, rename it).
5. Fill in:
   VITE_SUPABASE_URL=https://abcdxyz.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...your key...
6. In the terminal run: `npm install` (this installs @supabase/supabase-js), then `npm run dev`.
   Any time you change .env you must stop (Ctrl+C) and run `npm run dev` again.

## PART D. Turn on email login (easiest, do this first)
1. Supabase: Authentication -> Sign In / Providers (or "Providers"). Email should be Enabled.
2. For testing, switch OFF "Confirm email" so new accounts can log in immediately. Turn it back ON before real users arrive.
3. Authentication -> URL Configuration:
   - Site URL: http://localhost:5173
   - Redirect URLs: add http://localhost:5173 (later also your Netlify link).
4. Save.

## PART E. First test
1. Open http://localhost:5173 -> Get Started -> Sign up -> Use Email -> create an account -> complete the 4 profile steps.
2. Supabase Table Editor -> profiles: your row should be there. Storage -> avatars: your photo, if you uploaded one.
3. IMPORTANT: there are no demo students any more. Explore is empty until other real accounts exist.
   Create 2 more accounts: open a private/incognito window (or another browser) for each. Use different emails.
   Give them skills that complement each other (A teaches Java, wants UI/UX; B teaches UI/UX, wants Java).

## PART F. Test every feature (use 2 browser windows, account A and account B)
- Explore/Matches: A sees B. Click Send Request.
- Requests (B): Incoming shows A's request. Click Accept. (A) sees it under Accepted.
- Messages: after accepting, each side sees the other as a conversation. Send a message; it appears live on the other side.
  (You cannot message someone before the request is accepted. This is enforced by the database.)
- Sessions: schedule a session with the partner. Both see it. Mark it Complete, then rate with stars.
- Profiles/Explore: the partner's average rating updates.
- Community: post, like, comment, join a group.
- My Learning: Log progress. Progress stays after you log out and in.
- Avatar menu -> Sign out, then log in again: everything should still be there.

## PART G. Google login
1. Go to https://console.cloud.google.com, create a project (top bar -> New Project).
2. APIs & Services -> OAuth consent screen: choose External, fill app name (SkillSwap) and your email, save. Add your email as a test user while the app is in Testing.
3. APIs & Services -> Credentials -> Create credentials -> OAuth client ID -> Application type: Web application.
4. Authorized redirect URIs: add `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback` (copy the exact link from Supabase: Authentication -> Providers -> Google, "Callback URL").
5. Click Create. Copy the Client ID and Client secret.
6. Supabase: Authentication -> Providers -> Google -> Enable, paste Client ID and Client secret, Save.
   (The secret goes ONLY in the Supabase dashboard, never in your code.)
7. Test: Login page -> Continue with Google.
Before real launch, publish the consent screen (Google asks for verification only for sensitive scopes; basic login usually does not).

## PART H. Mobile number OTP
Phone login needs an SMS company, which is the only part that is not free.
1. Supabase: Authentication -> Providers -> Phone -> Enable.
2. Choose an SMS provider (Twilio, MessageBird, Vonage, ...). Create an account with that company and paste its keys into Supabase's Phone settings (the keys go in the dashboard only).
   Twilio trial accounts can usually only text numbers you have verified with them. For India, check the provider's rules on sender registration (DLT), which can take time.
3. While developing, look in the Phone provider settings for "test phone numbers and OTPs" (a fixed fake number and code, no SMS cost). Dashboard labels change, so search the Supabase docs for "phone test OTP" if you cannot find it.
Until this is set up, the mobile option shows the provider error, and email and Google keep working.

## PART I. Publish the website
1. In the project folder: `npm run build` (this reads your .env and bakes the URL and anon key into the files. That is fine, they are public keys).
2. Drag the `dist` folder to https://app.netlify.com/drop.
3. Copy your Netlify link (like https://skillswap-xyz.netlify.app).
4. Supabase: Authentication -> URL Configuration: set Site URL to that link and add it to Redirect URLs. Keep http://localhost:5173 in the list for testing.
5. Open the Netlify link and test signup and login again.
(For automatic deploys later: put the code on GitHub and connect it to Netlify, then add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY under Site configuration -> Environment variables.)

---------------------------------------------------------------------
## How the pieces connect
| Site feature        | Database table(s)                      | Code                         |
|---------------------|----------------------------------------|------------------------------|
| Login               | auth.users (built in)                  | AuthContext.jsx, LoginPage, ResetPassword |
| Profile + photo     | profiles + Storage bucket avatars      | AuthContext.saveProfile, api.js |
| Explore / Matches   | profiles                               | demoUsers.js store, matching.js |
| Requests            | exchange_requests                      | AppContext.sendRequest...    |
| Messages            | messages (+ Realtime)                  | AppContext.sendMessage       |
| Sessions            | sessions                               | AppContext.proposeSession... |
| Notifications       | notifications (written by DB triggers) | AppContext, NotificationBell |
| Block / report      | blocks, reports                        | ReportModal, AppContext      |
| Ratings             | reviews, rating_stats view             | AppContext.addRating         |
| Community           | posts, post_likes, post_comments, groups, group_members | AppContext.setPosts |
| My Learning         | skill_progress                         | AppContext.setProgress       |

Security in one paragraph: the anon key is public, so protection comes from Row Level Security (the policies in the SQL files). Example: you can only read requests you are part of, only the receiver can answer a request, only the other person can confirm a session you proposed, and you can only rate the other person of a completed session you attended.

---------------------------------------------------------------------
## PART J. Database update 2 (sessions with Online / Offline)
Supabase -> SQL Editor -> New query -> paste `backend/supabase/migration_002_meetings.sql` -> Run. Safe to run twice.

## PART K. Stronger passwords on the server too (recommended)
The website checks the password rules, but someone could call Supabase directly. Supabase -> Authentication -> Sign In / Providers -> Email (or Policies / Attack protection) -> Minimum password length 8, require lowercase, uppercase, digits and symbols. Save.

## PART L. Redirect URLs (needed for "Forgot password" and Google login)
Supabase -> Authentication -> URL Configuration:
- Site URL: your live link (or http://localhost:5173 while testing).
- Redirect URLs: add http://localhost:5173 and your live link. No trailing slash, no `#`.
Test: Login page -> Forgot password -> open the email link -> you land on "Choose a new password". If you land on the dashboard instead, use Settings -> Account Settings -> Change password.

---------------------------------------------------------------------
## PART M. Database update 3 (REQUIRED for this version)
Adds: live updates, notifications, report/block, delete account, real time zones, no double-booking, safer request/session rules.
1. Supabase -> SQL Editor -> New query -> paste `backend/supabase/migration_003_upgrade.sql` -> Run. Expect "Success. No rows returned". If you see an error, copy the exact message and line number.
   (Your existing sessions are treated as India time, Asia/Kolkata. If your first users were elsewhere, edit that zone name near the top of section 4 before running.)
2. New query -> paste `backend/supabase/tests/verify_setup.sql` -> Run. EVERY row must say PASS.
3. Optional but recommended, for reminders: Database -> Extensions -> enable `pg_cron`, then run migration_003 again. It then sends "Session starting soon" notifications every 5 minutes. Without it, reminders still show as a banner while the website is open.
4. In the website: avatar menu -> Help and Support -> **Run setup check**, then **Send myself a test notification**. You should see a toast and the bell count change within seconds.

## PART N. Google Meet (real links, no "ask to join")
This version creates Meet rooms with the **Google Meet REST API** instead of Google Calendar. Why: the room is created as OPEN so your partner joins without waiting to be admitted; nothing is written to anyone's calendar, so nothing is left behind when a session is rescheduled or cancelled (the same room is reused for a new time); and it asks for a narrower permission. People can add the session to their own calendar with the "Add to Google Calendar" / ".ics" buttons.
1. https://console.cloud.google.com -> select your project.
2. APIs & Services -> Library -> search **Google Meet REST API** -> Enable. (You may disable Google Calendar API now; it is no longer used.)
3. APIs & Services -> OAuth consent screen (Google Auth Platform -> Branding / Data Access in newer consoles): app name SkillSwap, your support email, User type External. Under Scopes / Data access add `https://www.googleapis.com/auth/meetings.space.created`. You can remove the old `calendar.events` scope.
4. While the app is in **Testing**, add every tester's Google email under **Test users** (max 100). Anyone else is blocked by Google.
5. Credentials -> your OAuth client (Web application) -> Authorized JavaScript origins: `http://localhost:5173` and your live link. No redirect URI needed.
6. Put the Client ID in `.env` as `VITE_GOOGLE_CLIENT_ID=...apps.googleusercontent.com` (never the client secret), restart `npm run dev`.
7. Test: Help and Support -> **Test Google Meet**. Google asks for permission once; you should see a real `meet.google.com/...` link and the text "Anyone with the link can join without being admitted".
If your Google account is a school/company account whose admin forbids open rooms, the app falls back to a normal room and tells you guests may need to ask to join.
If Google setup is not done, the button is hidden and people can still paste a link made at meet.new.
**I could not run Google sign-in here, so step 7 is the real test.** Common errors and what they mean are shown in plain words by the app (API not enabled, account not a test user, popup blocked).

## PART O. Real emails (SMTP). Needed before real users
Supabase's built-in email is limited to a handful of messages per hour and is for testing only. Symptom: "email rate limit exceeded" on sign-up or "Forgot password".
1. Create an account with an email provider that has a free tier (Resend, Brevo, ...). Verify your sending domain or address as they instruct.
2. Supabase -> Project Settings -> Authentication -> SMTP Settings -> Enable custom SMTP. Paste host, port, username, password and the sender address from the provider (these stay in the Supabase dashboard).
3. Authentication -> Sign In / Providers -> Email -> turn **Confirm email** back ON.
4. Test: sign up with a new email and check that the confirmation arrives within a minute (also check spam).

## PART P. Test everything (two accounts, A and B, in two browsers or one normal + one private window)
Tick each one. Anything that fails: note the exact message and send it to me.
1. Setup check (Help and Support) shows all green. Test notification works.
2. A sends B a request. **B sees the toast and bell instantly, without refreshing.** B accepts; **A is notified instantly.**
3. Messages: A sends B a message; B gets a toast and a bell entry. B opens the chat: the bell entry clears. Several messages in a row count up in ONE notification.
4. Sessions, online: A schedules a session 15 minutes from now (Online). B is notified instantly. B clicks **Confirm and create Meet link**, allows Google. Both see **Join Google Meet**. A is notified "confirmed" and "Meet link ready". A joins: B should enter without being admitted.
5. Try double-booking: A proposes another session at the same time with B: it must be refused.
6. Reschedule a confirmed session: the other person is notified, it returns to "Awaiting confirmation", the same Meet link stays.
7. Complete: the button is disabled until 10 minutes before the start. After it enables, click it: the rating box opens only after "Session marked as completed". Rate; the other person is notified and their rating updates live.
8. Cancel a session: the other person is notified. Cancelled sessions cannot be changed.
9. Time zones: change your computer's time zone (or use a friend abroad): the same session shows the correct local time to each person.
10. Midnight check: after 12:00 AM India time, the calendar highlights the correct date.
11. Block B from A: B disappears from A's lists, A's sessions with B are cancelled, B cannot message A, B is not told. Unblock in Settings -> Privacy and safety.
12. Report: send a report; in Supabase Table Editor -> reports you see it.
13. Notification settings: switch "Messages" off; B's messages no longer notify A.
14. Forgot password -> email -> new-password page -> log in with the new password.
15. Delete account (use a throwaway account): all rows disappear (check profiles in the Table Editor).
16. Run `npm test` (21+ tests pass) and `npm run build` (no errors).

## PART Q. Going public
- **Google verification (the 100 test-user limit).** Creating Meet rooms uses a "sensitive" scope, so until Google verifies the app only listed test users can use the Meet button. Everyone else can still paste a meet.new link. To lift the limit: Google Auth Platform -> Verification Center -> publish the app and submit it for verification (needs a public privacy policy URL: your /privacy page, a domain you own, and a short demo video). This is a Google review process; no code change can skip it and it can take days or weeks.
- **Legal pages.** `/terms` and `/privacy` are plain-language drafts written to match what the app does. Set VITE_SUPPORT_EMAIL and VITE_OPERATOR_NAME in `.env`, and have them reviewed by someone qualified (for example for India's data-protection rules and for how you handle users under 18) before launch.
- **Who can see profiles.** Every signed-in student can read public profile fields (that is how Explore works). New controls: hide yourself from Explore/Matches, block, report, and the Privacy Policy says so. For stronger control, verify student emails (e.g. only allow college email domains) before launch.
- **Moderation.** Reports land in Supabase -> Table Editor -> reports. Check it regularly and set `status` to reviewed/closed. To remove a bad account, delete the user under Authentication -> Users.
- **Phone login.** Keep `VITE_ENABLE_PHONE_LOGIN=false` unless you finish Part H. 
- Publish (Part I), backups (Supabase Pro), custom domain.

## Known limits of this version
- Explore and Matches load every student once and show 12 at a time. That is fine for a few thousand students; beyond that move search to the server.
- Chat shows the latest 500 messages overall.
- Email notifications are not included (in-app bell, toasts and desktop alerts are). Email alerts need a Supabase Edge Function and your email provider.
- Existing sessions saved before the time-zone update are treated as India time.

## Troubleshooting
- "Supabase is not connected yet" page: .env missing or misnamed, or dev server not restarted.
- "Invalid API key": wrong key copied (use anon/publishable, no spaces or quotes).
- "new row violates row-level security policy": the action is not allowed by a policy (messaging before a request is accepted, rating before Completed, booking with a non-partner).
- "The database is missing a recent update": run the newest migration (Part M).
- "relation ... does not exist": schema.sql or a migration was not run, or failed part-way.
- No live updates: run the Setup check; the "Live connection" line must pass. Make sure migration 003 section 8 ran (verify_setup.sql shows the realtime rows as PASS).
- Google error "redirect_uri_mismatch" on Google LOGIN: the URI in Google Console must match Supabase's Callback URL (Part G).
- Meet button says "access denied": the Google account is not a test user (Part N step 4) or permission was declined.
- Meet button says the API is disabled: enable Google Meet REST API (Part N step 2), wait a minute.
- Emails not arriving / rate limit: set up SMTP (Part O).
