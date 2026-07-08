# Deploy EduFlow on Vercel

## 1. Prerequisites

- GitHub repo connected to Vercel
- Supabase project with migrations applied:
  - `supabase/migrations/001_eduflow_data.sql`
  - `supabase/migrations/002_auth_workspaces_rls.sql`

## 2. Import project

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import the `eduflow` repository
3. **Root Directory:** `.` (repository root)
4. **Framework Preset:** Next.js (auto-detected)

## 3. Environment variables

Add in Vercel → Project → Settings → Environment Variables:

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon/public key |

Optional:

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_EDUFLOW_WORKSPACE_ID` | Single-tenant override (usually leave empty — auth creates workspaces) |

**Never** set `NEXT_PUBLIC_EDUFLOW_E2E_BYPASS` in production.

## 4. Supabase Auth redirect URLs

In Supabase → Authentication → URL Configuration:

- **Site URL:** `https://your-app.vercel.app`
- **Redirect URLs:** `https://your-app.vercel.app/login`

## 5. Deploy

Click **Deploy**. Vercel runs `npm run build` automatically.

## 6. First use

1. Open `https://your-app.vercel.app/signup`
2. Create admin account + φροντιστήριο name
3. Add students, teachers, courses
4. Run **AI Scheduler → Αυτόματη Δημιουργία**

## 7. CI tests (local / GitHub Actions)

```bash
npm install
npm run test:unit        # Vitest — scheduler constraints
npm run test:e2e         # Playwright — login + scheduler E2E
```

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Stuck on login loop | Run SQL migrations; check Supabase env vars |
| Cloud sync offline | Verify `eduflow_data` table exists and RLS policies applied |
| Email confirm blocks signup | Disable email confirmation in Supabase Auth settings (demo) or use onboarding after confirm |
