"use client";

import { useEffect, useState } from "react";
import {
  hydrateFromCloud,
  subscribeRealtimeSync,
  subscribeSyncStatus,
  type SyncStatus,
} from "../lib/data/cloud-sync";
import { installStorageBridge } from "../lib/data/storage-bridge";
import { getWorkspaceId } from "../lib/data/workspace";

type Props = {
  children: React.ReactNode;
};

export function DataSyncProvider({ children }: Props) {
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<SyncStatus>("loading");

  useEffect(() => {
    installStorageBridge();
    getWorkspaceId();

    const unsubStatus = subscribeSyncStatus(setStatus);

    hydrateFromCloud()
      .catch(() => {})
      .finally(() => setReady(true));

    const unsubRealtime = subscribeRealtimeSync();

    return () => {
      unsubStatus();
      unsubRealtime();
    };
  }, []);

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
      {status === "error" && (
        <div className="bg-amber-950/90 border-b border-amber-800 text-amber-200 text-xs text-center py-1.5 px-4">
          ⚠ Cloud sync προσωρινά offline — τα δεδομένα αποθηκεύονται τοπικά
        </div>
      )}
      {children}
    </>
  );
}
