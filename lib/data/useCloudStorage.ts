import { useCallback, useEffect, useState } from "react";

/** React hook — reads a cloud-synced localStorage key and refreshes on remote updates */
export function useCloudStorage<T>(key: string, fallback: T): [T, () => void] {
  const read = useCallback((): T => {
    if (typeof window === "undefined") return fallback;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }, [key, fallback]);

  const [value, setValue] = useState<T>(fallback);

  const reload = useCallback(() => {
    setValue(read());
  }, [read]);

  useEffect(() => {
    reload();
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<{ key?: string }>).detail;
      if (!detail?.key || detail.key === key) reload();
    };
    window.addEventListener("eduflow-data-changed", onChange);
    window.addEventListener("focus", reload);
    return () => {
      window.removeEventListener("eduflow-data-changed", onChange);
      window.removeEventListener("focus", reload);
    };
  }, [key, reload]);

  return [value, reload];
}
