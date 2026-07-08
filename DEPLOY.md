# Deploy EduFlow on Vercel

## Quick start (5 λεπτά)

1. **Supabase** — ακολούθησε [`supabase/SETUP.md`](supabase/SETUP.md)
2. **Vercel** — import repo + πρόσθεσε env vars (βήμα 3)
3. **Deploy** — κλικ Deploy ή push στο `main` (αν έχεις GitHub secrets)
4. **Έλεγχος** — `/signup` → `/onboarding` → `/health` (Production / Cloud)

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

### Pre-flight check (local)

```bash
export NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
export NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
npm run verify:deploy
npm run build
npm test
```

## 4. Supabase Auth redirect URLs

In Supabase → Authentication → URL Configuration:

- **Site URL:** `https://your-app.vercel.app`
- **Redirect URLs:** `https://your-app.vercel.app/login`

## 5. Deploy

### Option A — Vercel dashboard

Click **Deploy**. Vercel runs `npm run build` automatically.

### Option B — GitHub Actions CD (auto on `main`)

Add these **GitHub repository secrets** (Settings → Secrets → Actions):

| Secret | Πού το βρίσκεις |
|--------|------------------|
| `VERCEL_TOKEN` | [vercel.com/account/tokens](https://vercel.com/account/tokens) |
| `VERCEL_ORG_ID` | Vercel project → Settings → General (Team ID) |
| `VERCEL_PROJECT_ID` | Vercel project → Settings → General (Project ID) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API |

Workflow: `.github/workflows/deploy.yml`

- **Auto:** push στο `main` → verify + deploy production
- **Manual:** Actions → Deploy → Run workflow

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

CI workflow: `.github/workflows/ci.yml` (build + unit + E2E on every push/PR)

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Stuck on login loop | Run SQL migrations; check Supabase env vars + redirect URLs |
| Cloud sync offline | Verify `eduflow_data` table + RLS; login + onboarding required |
| Email confirm blocks signup | Disable email confirmation in Supabase Auth settings (demo) or use onboarding after confirm |
| Deploy workflow fails | Add all 5 GitHub secrets; or deploy via Vercel dashboard only |
| `/health` shows red Production checks | See [`supabase/SETUP.md`](supabase/SETUP.md) |
