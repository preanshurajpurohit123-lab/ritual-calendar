# Ritual — Monthly Routine Tracker

A Next.js + Supabase version of the paper-themed routine calendar prototype.
Habits, reminders, an activity log, and photos, all synced per user across devices.

## 1. Create a Supabase project

1. Go to https://supabase.com, create a free project.
2. In the dashboard, open **SQL Editor → New query**, paste the contents of
   `supabase/schema.sql`, and run it. This creates the tables, row-level
   security policies, and a public `photos` storage bucket.
3. Open **Authentication → Providers** and make sure **Email** is enabled.
   (Magic-link sign-in works out of the box — no password needed.)
4. Open **Settings → API** and copy your **Project URL** and **anon public key**.

## 2. Configure the app

```bash
cp .env.local.example .env.local
```

Edit `.env.local` and paste in your Supabase URL and anon key:

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

## 3. Install and run

```bash
npm install
npm run dev
```

Open http://localhost:3000 — it redirects to `/login`. Enter your email,
Supabase sends a magic sign-in link, and clicking it drops you into
`/calendar`.

## What's included

- **Auth** — email magic-link sign-in via Supabase Auth.
- **Today's page** — a physical, hand-drawn paper page (canvas mass-spring
  physics) showing today's date. Drag it up and it lifts, floats, and
  settles back — press **Calendar** to open the full month table.
- **Month table calendar** — the grid view with a ritual-ring completion
  indicator per day; click any day to open its panel.
- **Profile** — your avatar (click it to upload a new photo) and name in
  the header, derived from your account.
- **Habits** — add/remove recurring habits, check them off per day.
- **Reminders** — timed notes per day, sorted by time.
- **Activity log** — a free-text note per day, autosaved 500ms after you
  stop typing.
- **Photos** — attach images to a day's activity log, stored in Supabase
  Storage (`photos` bucket) and shown as thumbnails.
- **Row-level security** — every table is scoped so a user can only ever
  see and edit their own rows.
- **Paper theme** — the same warm, textured, hand-tracked visual style
  throughout (`app/globals.css`, `public/paper-texture.png`).

## Troubleshooting

**"Could not load your calendar data" banner, or adding a habit does
nothing.** This almost always means the tables/policies in
`supabase/schema.sql` were never fully created. Re-open the SQL editor,
paste the whole file again, and run it — the script is safe to re-run.
If it still errors on the storage-policy statements near the bottom
(`must be owner of table objects`), that's a permissions quirk on some
Supabase projects: run everything above the `STORAGE SETUP` comment
first, then set up the `photos`/`avatars` bucket policies manually via
**Dashboard → Storage → (bucket) → Policies → New policy → "Give users
access to a folder only to their own"**, using `auth.uid()` as the
folder-name match.

**Photo upload button stuck on "Uploading…".** This build wraps the
upload in `try/finally`, so the button always resets even if a request
fails — if you still see it hang, open the browser console: it almost
always means the `photos` storage bucket doesn't exist yet (see above).

**Avatar upload doesn't show up.** Same root cause — the `avatars`
bucket needs to exist with a policy that lets a user write to
`avatars/{their-user-id}/...`. Re-run `supabase/schema.sql`.

## Structure

```
app/
  layout.js         root layout, loads fonts
  globals.css        paper theme (ported from the HTML prototype)
  page.js            redirects "/" -> "/calendar"
  login/page.js       magic-link sign-in form
  calendar/page.js    the whole app: today's page + month table + day panel
components/
  PhysicalPage.jsx    canvas paper-physics "today" view (drag to float)
lib/
  supabaseClient.js  browser Supabase client singleton
supabase/
  schema.sql         tables, RLS policies, storage buckets (photos, avatars)
public/
  paper-texture.png  background texture image
```

## Deploying to production (Vercel)

1. Push this project to a GitHub repo.
2. Go to https://vercel.com, **New Project**, import the repo.
3. In **Environment Variables**, add `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (same values as your `.env.local`).
4. Deploy. Vercel auto-detects Next.js — no extra config needed.
5. In Supabase, go to **Authentication → URL Configuration** and add your
   production domain (e.g. `https://your-app.vercel.app`) to both the
   **Site URL** and **Redirect URLs** so magic links work in production.

### Production hardening already in place

- **`middleware.js`** — verifies the session server-side on every request
  and redirects signed-out users to `/login` before any page renders
  (rather than a client-side flash-then-redirect).
- **`app/auth/callback/route.js`** — exchanges the magic-link code for a
  session cookie (required for the PKCE flow used by `@supabase/ssr`).
- **`app/error.js` / `app/not-found.js` / `app/loading.js`** — App
  Router error boundary, 404 page, and route-transition loading state.
- **Row-level security** on every table, plus a storage policy scoping
  each user's uploaded photos to their own folder.
- **Optimistic UI with rollback** — e.g. toggling a habit updates
  instantly and reverts if the write fails.
- **Upload validation** — photo uploads are capped at 8MB and checked
  for an `image/*` MIME type before upload; filenames are sanitized.
- **Visible error/config banners** — if Supabase env vars are missing or
  a data fetch fails, the UI shows a banner with a retry button instead
  of failing silently.
- **`.gitignore`** excludes `.env*.local` so secrets never get committed.

### Before going live, also consider

- Rate limiting sign-in requests (Supabase has basic protection built in,
  but consider Cloudflare/Vercel rate limiting for extra safety).
- Turning on Supabase's daily backups (Settings → Database → Backups) if
  you're on a paid plan.
- Adding an email template customization in Supabase Auth so the
  magic-link email matches your branding.
- Monitoring: hook up Vercel Analytics or Sentry for error tracking.



### Next steps you might want

- **Streaks** — compute consecutive completed days per habit.
- **Weekly view** — a secondary view alongside the month grid.
- **Push/email notifications** — a scheduled Supabase Edge Function that
  emails today's reminders each morning.
- **Catch-up tearing** — the earlier prototype also had a mode where, if
  you hadn't opened the app in a few days, "today's page" would resist
  and tear as you dragged through the missed days before landing on
  today. This build's today's page always just floats — wiring the
  catch-up/tear behavior back in means tracking a `last_seen_date` and
  branching the physics based on it.
