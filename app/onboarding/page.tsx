"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";
import { createWorkspaceWithOwner } from "../../lib/auth/workspace-auth";
import { setActiveWorkspaceId } from "../../lib/data/workspace";
import { hydrateFromCloud } from "../../lib/data/cloud-sync";
import { installStorageBridge } from "../../lib/data/storage-bridge";
import { useAuth } from "../../components/AuthProvider";

export default function OnboardingPage() {
  const router = useRouter();
  const { user, refreshWorkspace } = useAuth();
  const [workspaceName, setWorkspaceName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceName.trim()) {
      setError("Δώσε όνομα φροντιστηρίου.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const workspaceId = await createWorkspaceWithOwner(workspaceName);
      setActiveWorkspaceId(workspaceId);
      installStorageBridge();
      await hydrateFromCloud();
      await refreshWorkspace();
      router.replace("/");
    } catch (err: any) {
      setError(err?.message || "Αποτυχία δημιουργίας φροντιστηρίου.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0e14] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 mb-4">
            <Building2 className="text-indigo-400" size={28} />
          </div>
          <h1 className="text-2xl font-black text-white">Ολοκλήρωση εγγραφής</h1>
          <p className="text-slate-500 text-sm mt-1">
            {user?.email ? `Συνδεδεμένος ως ${user.email}` : "Δημιούργησε το φροντιστήριό σου"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#1e2330] border border-slate-800 rounded-3xl p-6 space-y-4">
          {error && (
            <div className="text-rose-400 text-xs bg-rose-950/30 border border-rose-900/40 rounded-xl px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500">Όνομα φροντιστηρίου</label>
            <input
              required
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              className="mt-1 w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-indigo-500"
              placeholder="π.χ. Φροντιστήριο Αθήνας"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition"
          >
            {loading ? "Δημιουργία..." : "Ξεκίνα το EduFlow"}
          </button>
        </form>
      </div>
    </div>
  );
}
