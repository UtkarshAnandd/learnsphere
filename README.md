# LearnSphere

An e-learning platform built with Next.js, TypeScript and Tailwind CSS.

- **Courses and lessons:** long YouTube videos are split into short lessons.
- **Video upload:** students and tutors upload recorded videos from their phone gallery or computer, with a progress bar.
- **Personal dashboard:** progress per subject, plus a report-card grade from the student's own 1–5 "how well did I understand this" rating, and a "Revise these" list for low ratings.
- **YouTube integration:** tutors paste a playlist or video links in Tutor Studio. The app imports them as lessons, and students can rename, reorder or remove them. Videos load as lightweight thumbnails until clicked, so pages stay fast.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without any keys the app runs in **demo mode**, where accounts, progress and uploaded videos are saved in your browser.

## Go online with Supabase (about 10 minutes)

1. Create a free project at supabase.com.
2. Open **SQL Editor**, paste the whole of `supabase/schema.sql` and click **Run**. This creates the tables, security rules, the `videos` storage bucket and the starter courses.
3. Open **Authentication → Sign In / Providers → Email** and turn off **Confirm email**, so demo sign-ups log in straight away.
4. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from **Project Settings → API**.
5. Restart `npm run dev`.

## YouTube playlists

Single video links work without a key. To import whole playlists:

1. In Google Cloud Console, create a project and enable **YouTube Data API v3**.
2. Create an **API key** and put it in `.env.local` as `YOUTUBE_API_KEY`.

The key stays on the server (`src/app/api/youtube/route.ts`). Importing a playlist costs about 2 quota units per 50 videos, and the default quota is 10,000 units a day.

## Deploy

Push to GitHub, import the repo on vercel.com and add the same environment variables there.

## Limits worth knowing

- Supabase's free plan caps each uploaded file at 50 MB and total storage at 1 GB. Short recordings fit; for long lectures, compress them or move to a paid plan.
- Demo mode keeps data in one browser only. Use Supabase for anything shared.

## Project map

```
src/app/login              Log in / sign up (student or tutor)
src/app/(app)/dashboard    Personal dashboard and report card
src/app/(app)/courses      Course library and lesson player
src/app/(app)/upload       Video upload
src/app/(app)/progress     Full report card
src/app/(app)/studio       Tutor Studio (YouTube import)
src/app/api/youtube        Server route for the YouTube Data API
src/lib/store              Data layer: Supabase or browser (demo)
src/lib/stats.ts           Progress and grade calculations
src/app/globals.css        Theme colours ("Study Notebook" + dark "Chalkboard")
supabase/schema.sql        Database tables, security rules, storage, seed courses
```
