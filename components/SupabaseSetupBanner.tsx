import { AlertTriangle, ExternalLink } from "lucide-react";
import type { AuthConnectivity } from "../lib/auth/connectivity";

const STEPS = [
  "supabase.com → New project",
  "SQL Editor → τρέξε 001_eduflow_data.sql και 002_auth_workspaces_rls.sql",
  "Settings → API → αντιγραφή Project URL + Publishable/anon key",
  "Vercel → Environment Variables → πρόσθεσε τα 2 vars → Redeploy",
  "Supabase → Auth → απενεργοποίησε Email confirmations (demo)",
];

export function SupabaseSetupBanner({ connectivity }: { connectivity: AuthConnectivity }) {
  if (!connectivity || (connectivity.configured && connectivity.reachable)) {
    return null;
  }

  return (
    <div className="mb-4 text-amber-300 text-xs bg-amber-950/30 border border-amber-900/40 rounded-xl px-3 py-3 space-y-2">
      <div className="flex gap-2">
        <AlertTriangle size={14} className="shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">Απαιτείται ρύθμιση Supabase πριν την εγγραφή</p>
          <p className="text-amber-200/80 mt-1">{connectivity.message}</p>
          {connectivity.projectUrl && (
            <p className="text-amber-200/60 mt-1 font-mono">Project: {connectivity.projectUrl}</p>
          )}
          {connectivity.hint && <p className="text-amber-200/70 mt-1">{connectivity.hint}</p>}
        </div>
      </div>

      <ol className="list-decimal list-inside space-y-1 text-amber-200/80 pl-1">
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <a
        href="https://supabase.com/dashboard"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-indigo-300 hover:underline font-bold"
      >
        Άνοιγμα Supabase Dashboard <ExternalLink size={12} />
      </a>
    </div>
  );
}
