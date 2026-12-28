/**
 * How many times the reader has read each sutta to the end. Kept on this phone, though
 * each finish is also a telemetry event.
 * `useReadCounter` decides what counts.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { track } from "./telemetry";

const KEY = "pd-reads";

/** `done` once this reading has been counted, until the sutta is started again. */
type Reading = { times: number; done: boolean };

let reads: Record<string, Reading> = {};
const listeners = new Set<() => void>();

const loaded = AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (!raw) return;
    reads = JSON.parse(raw) as typeof reads;
    listeners.forEach((l) => l());
  })
  .catch(() => {});

/** Changes wait for the saved counts, so an early one can't overwrite them. */
function update(id: string, change: (r: Reading) => Reading) {
  void loaded.then(() => {
    const before = reads[id] ?? { times: 0, done: false };
    const after = change(before);
    if (after.times === before.times && after.done === before.done) return;
    reads = { ...reads, [id]: after };
    if (after.times > before.times) track("finished", id);
    listeners.forEach((l) => l());
    AsyncStorage.setItem(KEY, JSON.stringify(reads)).catch(() => {});
  });
}

export const startReading = (id: string) => update(id, (r) => ({ ...r, done: false }));

export const finishReading = (id: string) =>
  update(id, (r) => (r.done ? r : { times: r.times + 1, done: true }));

export function useTimesRead(id: string): number {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => reads[id]?.times ?? 0,
  );
}
