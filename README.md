# Noor Madrasa Manager (نور مدرسہ منیجر)

**Markazi Eidgah Sharif** — Bilingual (Urdu / English) Madrasa Management Platform & Installable Progressive Web App (PWA) backed by **Supabase** and deployed on **Cloudflare Pages**.

## Architecture

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS + TanStack Query + React Router (lazy-loaded route chunks)
- **Backend & Auth**: Supabase (`@supabase/supabase-js`) — PostgreSQL with Row Level Security (RLS), Supabase Auth, RPC functions (`next_admission_no`, `next_receipt_no`, `fee_status_for_month`, `attendance_summary`), and Storage buckets (`student-photos`, `madrasa-assets`)
- **PWA**: Installable app shell (`vite-plugin-pwa`) for mobile and desktop
- **Roles**: Mohtamim (`admin`), Ustad (`teacher` — scoped to assigned classes), Muhasib (`accountant`)
- **Strict Zakat Fund Isolation**: Zakat donations are tracked separately from general operational funds

## Environment Variables

Configure only these two public client variables in `.env` (or Cloudflare Pages Environment Variables):

```env
VITE_SUPABASE_URL="https://your-project-ref.supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-anon-key"
```

Never place a Supabase `service_role` key or secret key in the frontend.

## Supabase Database Setup

1. Create a new Supabase project.
2. Open the **SQL Editor** in Supabase and run `supabase/schema.sql` (creates all enums, tables, indexes, RPC functions, RLS policies, storage buckets, and the initial `madrasa_settings` + 4 default `classes` seed).
3. In **Authentication > Users**, create your initial Mohtamim (Admin) user, then promote their role in `public.profiles`:
   ```sql
   update public.profiles set role = 'admin', is_active = true where id = '<AUTH_USER_UUID>';
   ```
4. (Optional) Deploy an `invite-user` Supabase Edge Function using `SUPABASE_SERVICE_ROLE_KEY` server-side so Admins can send email invites directly from Settings > Users & Roles.

## Local Development & Verification

```bash
npm ci
npm run lint
npm test
npm run build
npm run dev
```

`npm run dev` runs on `http://localhost:3000`.

## Deploying to Cloudflare Pages

1. Connect your GitHub repository to **Cloudflare Pages**.
2. Build settings:
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under Cloudflare Pages **Settings > Environment variables**.
4. Repository includes:
   - `package-lock.json`
   - `.npmrc` (`legacy-peer-deps=true`)
   - `public/_redirects` (`/* /index.html 200` for SPA routing)
