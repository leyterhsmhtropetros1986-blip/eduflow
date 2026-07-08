import { WORKSPACE_ID_KEY } from "./sync-keys";

function generateWorkspaceId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `ws_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/** Workspace id — env override for single-tenant deploys, else persisted per browser */
export function getWorkspaceId(): string {
  if (typeof window === "undefined") {
    return process.env.NEXT_PUBLIC_EDUFLOW_WORKSPACE_ID || "default";
  }

  const fromEnv = process.env.NEXT_PUBLIC_EDUFLOW_WORKSPACE_ID;
  if (fromEnv) return fromEnv;

  const stored = localStorage.getItem(WORKSPACE_ID_KEY);
  if (stored) return stored;

  const created = generateWorkspaceId();
  localStorage.setItem(WORKSPACE_ID_KEY, created);
  return created;
}
