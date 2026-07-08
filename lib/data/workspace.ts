import { WORKSPACE_ID_KEY } from "./sync-keys";

let activeWorkspaceId: string | null = null;

export function setActiveWorkspaceId(id: string | null) {
  activeWorkspaceId = id;
  if (typeof window === "undefined") return;
  if (id) {
    localStorage.setItem(WORKSPACE_ID_KEY, id);
    localStorage.setItem("eduflow_active_workspace_id", id);
  } else {
    localStorage.removeItem("eduflow_active_workspace_id");
  }
}

export function getActiveWorkspaceId(): string | null {
  return activeWorkspaceId;
}

/** Workspace id for cloud sync — requires auth workspace or env override */
export function getWorkspaceId(): string {
  if (activeWorkspaceId) return activeWorkspaceId;

  if (typeof window === "undefined") {
    return process.env.NEXT_PUBLIC_EDUFLOW_WORKSPACE_ID || "";
  }

  const fromEnv = process.env.NEXT_PUBLIC_EDUFLOW_WORKSPACE_ID;
  if (fromEnv) return fromEnv;

  const fromAuth = localStorage.getItem("eduflow_active_workspace_id");
  if (fromAuth) {
    activeWorkspaceId = fromAuth;
    return fromAuth;
  }

  return "";
}

export function hasWorkspace(): boolean {
  return Boolean(getWorkspaceId());
}
