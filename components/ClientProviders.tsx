"use client";

import { DataSyncProvider } from "./DataSyncProvider";

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return <DataSyncProvider>{children}</DataSyncProvider>;
}
