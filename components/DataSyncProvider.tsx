"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  hydrateFromCloud,
  subscribeRealtimeSync,
  subscribeSyncStatus,
  type SyncStatus,
} from "../lib/data/cloud-sync";
import { installStorageBridge } from "../lib/data/storage-bridge";
import { getWorkspaceId, hasWorkspace } from "../lib/data/workspace";
import { isE2EBypass } from "../lib/test/e2e";

const SKIP_SYNC_PATHS = ["/login", "/signup", "/portal", "/onboarding"];

type Props = {
  children: React.ReactNode;
};

export function DataSyncProvider({ children }: Props) {
  const pathname = usePathname();
  const skipSync = isE2EBypass() || SKIP_SYNC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  const [ready, setReady] = useState(skipSync);
  const [status, setStatus] = useState<SyncStatus>(skipSync ? "offline" : "loading");

  useEffect(() => {
    installStorageBridge();
    const unsubStatus = subscribeSyncStatus(setStatus);

    if (skipSync) {
      setReady(true);
      return () => unsubStatus();
    }

    let cancelled = false;
    let unsubRealtime = () => {};

    const boot = async () => {
      for (let i = 0; i < 50; i++) {
        if (cancelled) return;
        if (hasWorkspace()) break;
        await new Promise((r) => setTimeout(r, 100));
      }

      if (!hasWorkspace()) {
        setStatus("offline");
        setReady(true);
        return;
      }

      try {
        await hydrateFromCloud();
      } catch {
        /* offline fallback */
      }

      if (!cancelled) {
        unsubRealtime = subscribeRealtimeSync();
        setReady(true);
      }
    };

    boot();

    return () => {
      cancelled = true;
      unsubStatus();
      unsubRealtime();
    };
  }, [skipSync, pathname]);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0e14] text-white">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-bold text-indigo-300">Σύνδεση με cloud...</p>
          <p className="text-[11px] text-slate-500">Φόρτωση δεδομένων φροντιστηρίου</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {!skipSync && status === "error" && (
        <div className="bg-amber-950/90 border-b border-amber-800 text-amber-200 text-xs text-center py-1.5 px-4">
          ⚠ Cloud sync προσωρινά offline — τα δεδομένα αποθηκεύονται τοπικά
        </div>
      )}
      {children}
    </>
  );
}
