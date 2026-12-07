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

## Initial Admin Setup

After deployment, open `/setup` on the app, enter your name, email, a strong password, and the one-time setup code supplied by the project owner. The server-side `bootstrap-admin` Edge Function validates and consumes the code once, creates the first administrator account, and assigns the admin role. The code is never stored in frontend source. Sign in at `/login` with the same email and password.

The bootstrap function is intentionally deployed with JWT verification disabled because no user session exists yet; it validates a high-entropy, single-use code on the server before creating the first admin. All later staff invitations require an authenticated active admin through `invite-user`.

## Supabase Database Setup

1. Create a new Supabase project.
2. Open the **SQL Editor** in Supabase and run `supabase/schema.sql` (creates all enums, tables, indexes, RPC functions, RLS policies, storage buckets, and the initial `madrasa_settings` + 4 default `classes` seed).
3. In **Authentication > Users**, create your initial Mohtamim (Admin) user, then promote their role in `public.profiles`:
   ```sql
   update public.profiles set role = 'admin', is_active = true where id = '<AUTH_USER_UUID>';
   ```
4. If this is an **existing** Supabase project, run both migration files in the SQL Editor, in filename order:
   - `supabase/migrations/202612060001_prevent_self_role_escalation.sql` — prevents a new user from choosing their own role through signup metadata.
   - `supabase/migrations/202612060002_teacher_rls_scope.sql` — restricts teachers to their assigned classes, students, timetable, attendance, and student photos.
5. Apply the remaining migrations in filename order, including `202612070001_harden_function_privileges.sql`, `202612070002_initial_admin_setup.sql`, and `202612070003_validate_admin_setup_token.sql`, and `202612070004_index_foreign_keys.sql`, and `202612070005_service_role_setup_token_policy.sql`.
6. Create a one-time setup code in the SQL Editor using:
   ```sql
   with generated as (select gen_random_uuid()::text || '-' || gen_random_uuid()::text as token), stored as (
     insert into public.initial_admin_setup_tokens (id, token_hash)
     select true, md5(token) from generated
     on conflict (id) do update set token_hash = excluded.token_hash, consumed_at = null
   ) select token from generated;
   ```
   Keep the returned code private and give it only to the first administrator.
7. Deploy the staff invitation Edge Function (required for Settings > Users & Roles > Invite User):
   ```bash
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase functions deploy invite-user
   supabase functions deploy bootstrap-admin
   ```
   The function verifies the caller's active Admin profile before using the server-side service role key. Keep `SUPABASE_SERVICE_ROLE_KEY` on the Supabase server only; never add it to Cloudflare or any `VITE_*` variable.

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
