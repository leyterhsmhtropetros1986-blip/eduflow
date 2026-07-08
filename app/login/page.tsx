"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap, LogIn } from "lucide-react";
import { signIn } from "../../lib/auth/auth";
import { translateAuthError } from "../../lib/auth/errors";
import { checkAuthConnectivity, type AuthConnectivity } from "../../lib/auth/connectivity";
import { resolveActiveWorkspace } from "../../lib/auth/workspace-auth";
import { setActiveWorkspaceId } from "../../lib/data/workspace";
import { SupabaseSetupBanner } from "../../components/SupabaseSetupBanner";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [connectivity, setConnectivity] = useState<AuthConnectivity | null>(null);

  useEffect(() => {
    checkAuthConnectivity().then(setConnectivity);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signIn(email, password);
      const ws = await resolveActiveWorkspace();
      if (ws) {
        setActiveWorkspaceId(ws.id);
        router.replace("/");
      } else {
        router.replace("/onboarding");
      }
    } catch (err: any) {
      setError(translateAuthError(err?.message || "Αποτυχία σύνδεσης."));
    } finally {
      setLoading(false);
    }
  };

  const supabaseReady = connectivity?.configured && connectivity?.reachable;

  return (
    <div className="min-h-screen bg-[#0b0e14] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 mb-4">
            <GraduationCap className="text-indigo-400" size={28} />
          </div>
          <h1 className="text-2xl font-black text-white">EduFlow</h1>
          <p className="text-slate-500 text-sm mt-1">Σύνδεση διαχειριστή φροντιστηρίου</p>
        </div>

        {connectivity && <SupabaseSetupBanner connectivity={connectivity} />}

        <form onSubmit={handleSubmit} className="bg-[#1e2330] border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl">
          {error && (
            <div className="text-rose-400 text-xs bg-rose-950/30 border border-rose-900/40 rounded-xl px-3 py-2">
              {error}
            </div>
          )}

          <div className="text-[11px] text-slate-500 bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2">
            <strong className="text-slate-400">Πρώτη φορά;</strong> Δεν υπάρχει προεγκατεστημένος λογαριασμός.
            Πήγαινε σε{" "}
            <Link href="/signup" className="text-indigo-400 hover:underline font-bold">
              Εγγραφή φροντιστηρίου
            </Link>{" "}
            για να δημιουργήσεις admin λογαριασμό.
          </div>

          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-indigo-500"
              placeholder="το-email-σου@frontistirio.gr"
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
              className="mt-1 w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-indigo-500"
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            disabled={loading || connectivity === null || !supabaseReady}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition"
          >
            <LogIn size={16} />
            {loading ? "Σύνδεση..." : "Σύνδεση"}
          </button>
        </form>

        <p className="text-center text-slate-500 text-xs mt-6">
          Δεν έχεις λογαριασμό;{" "}
          <Link href="/signup" className="text-indigo-400 hover:underline font-bold">
            Εγγραφή φροντιστηρίου
          </Link>
        </p>
      </div>
    </div>
  );
}
