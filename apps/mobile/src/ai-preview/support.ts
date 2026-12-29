/**
 * When Ask may show the Supporter card: once a day after the third question, and where the
 * day's questions run out. Never to someone who may be having a hard time, for a week after
 * any sign of it. Kept on the phone only. docs/architecture/purchases.md
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

import type { Answer, Trouble } from "./ask";

const KEY = "pd-ask-support";
const AFTER = 3;
const QUIET_MS = 7 * 24 * 3600_000;

type Saved = { day: string; asked: number; shown: boolean; quietUntil: number };

/** The same day as the server's limit, which starts again at midnight UTC. */
const today = () => new Date().toISOString().slice(0, 10);

async function load(): Promise<Saved> {
  const none = { day: today(), asked: 0, shown: false, quietUntil: 0 };
  try {
    const saved: Saved = { ...none, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? "{}") };
    return saved.day === none.day ? saved : { ...none, quietUntil: saved.quietUntil };
  } catch {
    return none;
  }
}

const save = (s: Saved) => AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});

/** Whether there was a sign of distress in the last week. Then there is no daily stop either. */
export const isQuiet = async (): Promise<boolean> => (await load()).quietUntil > Date.now();

/** Notes a reply from the server, and says whether a card may follow it. */
export async function mayFollow(reply: Answer | Trouble): Promise<boolean> {
  const s = await load();
  if (reply.calm === false) s.quietUntil = Date.now() + QUIET_MS;
  if ("answered" in reply) s.asked += 1;
  await save(s);
  if (s.quietUntil > Date.now()) return false;
  return "answered" in reply ? s.asked >= AFTER && !s.shown : !!reply.stop;
}

/** The card was on screen, so the one after the third question doesn't come back today. */
export async function cardShown(): Promise<void> {
  await save({ ...(await load()), shown: true });
}
