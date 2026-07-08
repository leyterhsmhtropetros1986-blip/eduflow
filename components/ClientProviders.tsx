"use client";

import { AuthProvider } from "./AuthProvider";
import { DataSyncProvider } from "./DataSyncProvider";

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <DataSyncProvider>{children}</DataSyncProvider>
    </AuthProvider>
  );
}
