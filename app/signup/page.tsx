"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, UserPlus } from "lucide-react";
import { signUp } from "../../lib/auth/auth";
import { translateAuthError } from "../../lib/auth/errors";
import { checkAuthConnectivity, type AuthConnectivity } from "../../lib/auth/connectivity";
import { createWorkspaceWithOwner } from "../../lib/auth/workspace-auth";
import { setActiveWorkspaceId } from "../../lib/data/workspace";
import { hydrateFromCloud } from "../../lib/data/cloud-sync";
import { installStorageBridge } from "../../lib/data/storage-bridge";
import { SupabaseSetupBanner } from "../../components/SupabaseSetupBanner";

export default function SignupPage() {
  const router = useRouter();
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [connectivity, setConnectivity] = useState<AuthConnectivity | null>(null);

  useEffect(() => {
    checkAuthConnectivity().then(setConnectivity);
  }, []);

  const supabaseReady = connectivity?.configured && connectivity?.reachable;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!supabaseReady) {
      setError("Ρύθμισε πρώτα το Supabase (βλ. οδηγίες παραπάνω) και κάνε Redeploy στο Vercel.");
      return;
    }

    if (password.length < 6) {
      setError("Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες.");
      return;
    }
    if (password !== confirm) {
      setError("Οι κωδικοί δεν ταιριάζουν.");
      return;
    }
    if (!workspaceName.trim()) {
      setError("Δώσε όνομα φροντιστηρίου.");
      return;
    }

    setLoading(true);
    try {
      const { session } = await signUp(email, password);

      if (!session) {
        setError(
          "Ο λογαριασμός δημιουργήθηκε. Έλεγξε το email σου για επιβεβαίωση και μετά συνδέσου."
        );
        return;
      }

      const workspaceId = await createWorkspaceWithOwner(workspaceName);
      setActiveWorkspaceId(workspaceId);

      installStorageBridge();
      await hydrateFromCloud();

      router.replace("/");
    } catch (err: any) {
      setError(translateAuthError(err?.message || "Αποτυχία εγγραφής."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0e14] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 mb-4">
            <Building2 className="text-emerald-400" size={28} />
          </div>
          <h1 className="text-2xl font-black text-white">Νέο Φροντιστήριο</h1>
          <p className="text-slate-500 text-sm mt-1">Δημιούργησε λογαριασμό EduFlow</p>
        </div>

        {connectivity && <SupabaseSetupBanner connectivity={connectivity} />}

        <form onSubmit={handleSubmit} className="bg-[#1e2330] border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl">
          {error && (
            <div className={`text-xs rounded-xl px-3 py-2 border ${
              error.includes("email") ? "text-amber-300 bg-amber-950/30 border-amber-900/40" : "text-rose-400 bg-rose-950/30 border-rose-900/40"
            }`}>
              {error}
            </div>
          )}

          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500">Όνομα φροντιστηρίου</label>
            <input
              required
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              className="mt-1 w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-emerald-500"
              placeholder="π.χ. Kybos"
            />
          </div>

          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500">Email διαχειριστή</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-emerald-500"
              placeholder="leyteris@example.com"
              autoComplete="email"
            />
          </div>

          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500">Κωδικός</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-emerald-500"
              autoComplete="new-password"
            />
          </div>

          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500">Επιβεβαίωση κωδικού</label>
            <input
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="mt-1 w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-emerald-500"
              autoComplete="new-password"
            />
          </div>

          <button
            type="submit"
            disabled={loading || connectivity === null || !supabaseReady}
            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition"
          >
            <UserPlus size={16} />
            {loading ? "Δημιουργία..." : supabaseReady ? "Δημιουργία λογαριασμού" : "Αναμονή ρύθμισης Supabase..."}
          </button>
        </form>

        <p className="text-center text-slate-500 text-xs mt-6">
          Έχεις ήδη λογαριασμό;{" "}
          <Link href="/login" className="text-indigo-400 hover:underline font-bold">
            Σύνδεση
          </Link>
        </p>
      </div>
    </div>
  );
}
