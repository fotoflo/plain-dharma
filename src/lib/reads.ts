/**
 * How many times this reader has read each talk to the end. Kept in this browser only.
 * `TalkEnd` decides what counts. The app has the same in apps/mobile/src/lib/reads.ts.
 */

import { saved } from "./saved";

/** `done` once this reading has been counted, until the talk is started again. */
type Reading = { times: number; done: boolean };

const store = saved<Record<string, Reading>>("pd-reads", (raw) =>
  raw && typeof raw === "object" ? (raw as Record<string, Reading>) : null,
);

function update(slug: string, change: (r: Reading) => Reading) {
  const reads = store.get() ?? {};
  const before = reads[slug] ?? { times: 0, done: false };
  const after = change(before);
  if (after.times === before.times && after.done === before.done) return;
  store.set({ ...reads, [slug]: after });
}

export const startReading = (slug: string) => update(slug, (r) => ({ ...r, done: false }));

export const finishReading = (slug: string) =>
  update(slug, (r) => (r.done ? r : { times: r.times + 1, done: true }));

export const useTimesRead = (slug: string): number => store.use()?.[slug]?.times ?? 0;
