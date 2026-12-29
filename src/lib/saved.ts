/**
 * A value kept in this browser's local storage and shared by every component that reads
 * it. The page is prerendered without it, so it is null until the browser has loaded it.
 */

import { useSyncExternalStore } from "react";

export type Saved<T> = {
  get: () => T | null;
  set: (next: T | null) => void;
  /** The value, or null while there is none. */
  use: () => T | null;
};

export function saved<T>(key: string, check: (raw: unknown) => T | null): Saved<T> {
  let value: T | null = null;
  let loaded = false;
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach((l) => l());

  const load = () => {
    try {
      value = check(JSON.parse(localStorage.getItem(key) ?? "null"));
    } catch {
      value = null;
    }
  };
  const get = () => {
    if (!loaded && typeof window !== "undefined") {
      loaded = true;
      load();
    }
    return value;
  };
  // Another tab changed it.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== key && e.key !== null) return;
    load();
    tell();
  };

  return {
    get,
    set(next) {
      loaded = true;
      value = next;
      try {
        if (next === null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Private mode or no room: it lasts until the tab closes.
      }
      tell();
    },
    use: () =>
      useSyncExternalStore(
        (l) => {
          if (listeners.size === 0) window.addEventListener("storage", onStorage);
          listeners.add(l);
          return () => {
            listeners.delete(l);
            if (listeners.size === 0) window.removeEventListener("storage", onStorage);
          };
        },
        get,
        () => null,
      ),
  };
}
