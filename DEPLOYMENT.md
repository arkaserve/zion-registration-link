# HOLY CONVOCATION 2027 — Deployment Guide

## Stack
- Next.js 16 (App Router) + TypeScript + Tailwind CSS
- Supabase (Postgres + Row Level Security) for registration storage
- Vitest + React Testing Library for tests

## 1. Create Supabase project

1. Go to https://supabase.com and create a new project.
2. Run the migration in **Supabase SQL editor**:
   ```sql
   -- File: supabase/migrations/001_holy_convocation_2027.sql
   -- (paste the contents of that file)
   ```
3. Confirm the `hc2027_registrations` table exists with RLS enabled and the `anon_insert` policy.

## 2. Environment variables

Copy `.env.local.example` to `.env.local` and fill in:

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → service_role key (**keep secret**) |
| `ADMIN_SECRET` | Pick any strong random string (e.g. `openssl rand -base64 32`) |

## 3. Deploy

### Option A — Vercel (recommended)
```bash
npm i -g vercel
vercel
# Set the four env vars in Vercel dashboard → Project → Settings → Environment Variables
```
The app will be live at a Vercel URL. Add a custom domain in the Vercel dashboard if desired (e.g. `events.zionprayerhouse.org`).

### Option B — Any Node.js host
```bash
npm run build
npm start
```

## 4. Link from WordPress
In any WordPress page (e.g. the Events page), add a button or link pointing to the deployed URL:
```
https://events.zionprayerhouse.org/holy-convocation-2027
```
Or embed the registration page in an iframe (the site supports cross-origin embedding).

## 5. Admin / Organiser report

Navigate to `/admin` on your deployed site. Enter the `ADMIN_SECRET` to unlock:
- Summary statistics
- Night-by-night estimated room demand
- Full registrant table with CSV export

**Keep the admin URL private** — the page requires the secret, but share the URL only with authorized organizers.

## 6. What still needs organiser input (marked "To be announced")
- Exact venue name and address
- Event schedule / programme by day
- Organiser contact details (phone, email)
- Hotel / accommodation arrangements

Update these in:
- `src/app/holy-convocation-2027/page.tsx` — search for "To be announced"
- `src/app/privacy/page.tsx` — organiser contact section
- `src/components/RegistrationForm.tsx` — success card contact note

## 7. Enabling email / SMS notifications
The registration system captures consent but does **not** send emails/SMS out of the box.

To enable email confirmations:
1. Add Resend, SendGrid, or similar to the project
2. Add the API key as an env var
3. Call the provider in `src/app/api/register/route.ts` after the successful insert, gated on `consent_email`

The DB already stores `consent_email` and `consent_sms` per registrant.

## 8. Test commands
```bash
npm test          # run all 52 tests
npm run build     # production build (must pass before deploy)
```
