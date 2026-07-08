import { createClient } from "../../utils/supabase/client";
import { CLOUD_SYNC_KEYS, SYNC_META_KEY, isCloudSyncKey } from "./sync-keys";
import { setLocalItemWithoutSync } from "./storage-bridge";
import { getWorkspaceId } from "./workspace";

export type SyncMeta = Record<string, string>;
export type SyncStatus = "idle" | "loading" | "synced" | "syncing" | "offline" | "error";

type RemoteRow = {
  storage_key: string;
  data: unknown;
  updated_at: string;
};

let statusListeners = new Set<(status: SyncStatus) => void>();
let currentStatus: SyncStatus = "idle";

export function getSyncStatus(): SyncStatus {
  return currentStatus;
}

export function subscribeSyncStatus(listener: (status: SyncStatus) => void): () => void {
  statusListeners.add(listener);
  listener(currentStatus);
  return () => statusListeners.delete(listener);
}

function setStatus(status: SyncStatus) {
  currentStatus = status;
  statusListeners.forEach((l) => l(status));
}

function readSyncMeta(): SyncMeta {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(SYNC_META_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeSyncMeta(meta: SyncMeta) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
}

function touchLocalMeta(key: string) {
  const meta = readSyncMeta();
  meta[key] = new Date().toISOString();
  writeSyncMeta(meta);
}

function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export async function fetchRemoteRows(workspaceId: string): Promise<RemoteRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("eduflow_data")
    .select("storage_key, data, updated_at")
    .eq("workspace_id", workspaceId);

  if (error) throw error;
  return (data || []) as RemoteRow[];
}

export async function upsertRemoteRow(
  workspaceId: string,
  key: string,
  rawValue: string
): Promise<void> {
  if (!isCloudSyncKey(key)) return;

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawValue);
  } catch {
    parsed = rawValue;
  }

  const supabase = createClient();
  const { error } = await supabase.from("eduflow_data").upsert(
    {
      workspace_id: workspaceId,
      storage_key: key,
      data: parsed,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "workspace_id,storage_key" }
  );

  if (error) throw error;
  touchLocalMeta(key);
}

const pendingWrites = new Map<string, ReturnType<typeof setTimeout>>();
const DEBOUNCE_MS = 600;

export function queueCloudWrite(key: string, value: string) {
  if (!isCloudSyncKey(key) || !isSupabaseConfigured() || !getWorkspaceId()) return;

  const existing = pendingWrites.get(key);
  if (existing) clearTimeout(existing);

  pendingWrites.set(
    key,
    setTimeout(async () => {
      pendingWrites.delete(key);
      try {
        setStatus("syncing");
        await upsertRemoteRow(getWorkspaceId(), key, value);
        setStatus("synced");
      } catch (err) {
        console.error(`[EduFlow] Cloud sync failed for ${key}`, err);
        setStatus("error");
      }
    }, DEBOUNCE_MS)
  );
}

/** Pull remote data on startup; migrate local data when cloud is empty */
export async function hydrateFromCloud(): Promise<void> {
  if (typeof window === "undefined") return;
  if (!isSupabaseConfigured()) {
    setStatus("offline");
    return;
  }

  const workspaceId = getWorkspaceId();
  if (!workspaceId) {
    setStatus("offline");
    return;
  }

  setStatus("loading");

  try {
    const remoteRows = await fetchRemoteRows(workspaceId);
    const remoteByKey = new Map(remoteRows.map((r) => [r.storage_key, r]));
    const meta = readSyncMeta();

    for (const key of CLOUD_SYNC_KEYS) {
      const localRaw = localStorage.getItem(key);
      const remote = remoteByKey.get(key);

      if (remote?.data !== undefined && remote?.data !== null) {
        const remoteTs = remote.updated_at || "";
        const localTs = meta[key] || "";

        if (!localRaw || remoteTs > localTs) {
          setLocalItemWithoutSync(key, JSON.stringify(remote.data));
          meta[key] = remoteTs || new Date().toISOString();
        }
      } else if (localRaw) {
        await upsertRemoteRow(workspaceId, key, localRaw);
      }
    }

    writeSyncMeta(meta);
    setStatus("synced");
  } catch (err) {
    console.error("[EduFlow] Cloud hydrate failed — using local cache", err);
    setStatus("offline");
  }
}

let realtimeChannel: ReturnType<ReturnType<typeof createClient>["channel"]> | null = null;

export function subscribeRealtimeSync() {
  if (typeof window === "undefined" || !isSupabaseConfigured()) return () => {};
  if (realtimeChannel) return () => {};

  const workspaceId = getWorkspaceId();
  if (!workspaceId) return () => {};

  const supabase = createClient();

  realtimeChannel = supabase
    .channel(`eduflow-sync-${workspaceId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "eduflow_data",
        filter: `workspace_id=eq.${workspaceId}`,
      },
      (payload) => {
        const row = payload.new as RemoteRow & { workspace_id?: string };
        if (!row?.storage_key || !isCloudSyncKey(row.storage_key)) return;
        if (row.data === undefined || row.data === null) return;

        setLocalItemWithoutSync(row.storage_key, JSON.stringify(row.data));
        const meta = readSyncMeta();
        meta[row.storage_key] = row.updated_at || new Date().toISOString();
        writeSyncMeta(meta);

        window.dispatchEvent(
          new CustomEvent("eduflow-data-changed", { detail: { key: row.storage_key } })
        );
      }
    )
    .subscribe();

  return () => {
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
  };
}
