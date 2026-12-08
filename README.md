# Bill Splitter

A simple bill splitter built with Next.js. Split a bill evenly or by item, with
tax and tip, then log in to save splits and look back at them on the History page.
Data is stored in [Supabase](https://supabase.com).

## Setup

1. **Install packages**

   ```
   npm install
   ```

2. **Create a Supabase project** at https://supabase.com/dashboard (the free plan is fine).

3. **Create the database table.** In your Supabase project, open
   **SQL Editor → New query**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql)
   and click **Run**.

4. **Turn off email confirmation.** Go to **Authentication → Sign In / Providers → Email**
   and switch off **Confirm email**, then save. New accounts can then log in right away.

5. **Add your keys.** Copy `.env.example` to `.env.local` and fill in the values from
   **Project Settings → API** (Project URL and the `anon` / publishable key):

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```

   `.env.local` is ignored by git, so your keys stay on your computer.

6. **Run it**

   ```
   npm run dev
   ```

   Then open http://localhost:3000.

## Pages

- `/` — the calculator, with a **Save** button (when logged in)
- `/login` — log in or create an account with email and password
- `/history` — your saved splits, newest first, with delete

Each user can only see and delete their own splits (enforced by Row Level Security
in `supabase/schema.sql`).
