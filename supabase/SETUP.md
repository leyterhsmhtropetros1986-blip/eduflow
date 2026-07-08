# Supabase Setup — EduFlow

Οδηγός βήμα-βήμα για production cloud sync + auth.

## 1. Δημιουργία project

1. [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**
2. Κράτα το **Project URL** και το **anon public key** (Settings → API)

## 2. SQL migrations

Στο **SQL Editor**, τρέξε **με τη σειρά**:

### Βήμα Α — `001_eduflow_data.sql`

Δημιουργεί τον πίνακα `eduflow_data` για JSON cloud backup ανά workspace.

### Βήμα Β — `002_auth_workspaces_rls.sql`

Δημιουργεί:
- `workspaces`, `workspace_members`
- RLS policies (μόνο μέλη workspace βλέπουν/γράφουν data)
- RPC `create_workspace_with_owner` για onboarding

> Αν το `001` έχει ήδη τρέξει, το `002` αντικαθιστά το permissive anon policy με secure RLS.

## 3. Auth ρυθμίσεις

**Authentication → Providers → Email:** ενεργό

**Authentication → URL Configuration** (μετά το Vercel deploy):

| Πεδίο | Τιμή |
|-------|------|
| Site URL | `https://your-app.vercel.app` |
| Redirect URLs | `https://your-app.vercel.app/login` |

**Για demo / γρήγορο signup:** Authentication → Providers → Email → **Disable email confirmations**

Αλλιώς ο χρήστης πρέπει να επιβεβαιώσει email πριν το onboarding.

## 4. Realtime (προαιρετικό έλεγχος)

Database → Replication → `eduflow_data` πρέπει να είναι στο `supabase_realtime` publication.
Το migration `001` το προσθέτει αυτόματα.

## 5. Env vars

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...
```

**Μην** βάλεις το `service_role` key στο frontend.

## 6. Έλεγχος

Μετά το deploy:

1. `/signup` → δημιουργία λογαριασμού
2. `/onboarding` → όνομα φροντιστηρίου
3. Πρόσθεσε μαθητή → άνοιξε σε άλλο browser/device με ίδιο login → τα data πρέπει να συγχρονίζονται
4. `/health` → ενότητα **Production / Cloud** πρέπει να δείχνει πράσινα checks

## Troubleshooting

| Σύμπτωμα | Λύση |
|----------|------|
| Login loop | Έλεγξε redirect URLs + migrations |
| `relation "workspaces" does not exist` | Τρέξε `002_auth_workspaces_rls.sql` |
| Cloud sync offline | Σύνδεση + workspace απαιτούνται· έλεγξε RLS |
| Signup: «Δεν υπάρχει σύνδεση με Supabase» | Το project URL δεν υπάρχει ή είναι λάθος. Δημιούργησε νέο project, βάλε σωστά env vars στο Vercel, **Redeploy** |
| Env vars changed but app still fails | `NEXT_PUBLIC_*` vars χρειάζονται **νέο deploy** — δεν αλλάζουν live |
| Signup χωρίς email | Απενεργοποίησε email confirmation ή επιβεβαίωσε inbox |
