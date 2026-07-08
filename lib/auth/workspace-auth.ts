import { createClient } from "../../utils/supabase/client";

export type WorkspaceInfo = {
  id: string;
  name: string;
  role: string;
};

export async function createWorkspaceWithOwner(name: string): Promise<string> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("create_workspace_with_owner", {
    p_name: name.trim(),
  });
  if (error) throw error;
  return data as string;
}

export async function fetchUserWorkspaces(): Promise<WorkspaceInfo[]> {
  const supabase = createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return [];

  const { data, error } = await supabase
    .from("workspace_members")
    .select("role, workspaces(id, name)")
    .eq("user_id", userId);

  if (error) throw error;

  return (data || [])
    .map((row: any) => ({
      id: row.workspaces?.id as string,
      name: row.workspaces?.name as string,
      role: row.role as string,
    }))
    .filter((w) => w.id && w.name);
}

export async function resolveActiveWorkspace(): Promise<WorkspaceInfo | null> {
  const workspaces = await fetchUserWorkspaces();
  if (!workspaces.length) return null;

  const stored =
    typeof window !== "undefined"
      ? localStorage.getItem("eduflow_active_workspace_id")
      : null;

  const match = stored
    ? workspaces.find((w) => w.id === stored)
    : null;

  return match || workspaces[0];
}
