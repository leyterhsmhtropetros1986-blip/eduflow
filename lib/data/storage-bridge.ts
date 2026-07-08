import { isCloudSyncKey } from "./sync-keys";
import { queueCloudWrite } from "./cloud-sync";

let installed = false;
let applyingRemote = false;

/** Patch localStorage so every eduflow_* write auto-syncs to Supabase */
export function installStorageBridge() {
  if (typeof window === "undefined" || installed) return;
  installed = true;

  const proto = Storage.prototype;
  const originalSetItem = proto.setItem;
  const originalRemoveItem = proto.removeItem;

  proto.setItem = function (key: string, value: string) {
    originalSetItem.call(this, key, value);
    if (!applyingRemote && isCloudSyncKey(key)) {
      queueCloudWrite(key, value);
    }
  };

  proto.removeItem = function (key: string) {
    originalRemoveItem.call(this, key);
    if (!applyingRemote && isCloudSyncKey(key)) {
      queueCloudWrite(key, "null");
    }
  };

  (window as Window & { __eduflowStorageBridge?: boolean }).__eduflowStorageBridge = true;
}

export function setLocalItemWithoutSync(key: string, value: string) {
  applyingRemote = true;
  try {
    localStorage.setItem(key, value);
  } finally {
    applyingRemote = false;
  }
}
