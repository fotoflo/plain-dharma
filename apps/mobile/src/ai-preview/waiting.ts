/**
 * "Your answer is ready", for a reader who leaves the app while Ask is still writing.
 *
 * Sending a question asks for permission to notify, and the question goes whatever they say.
 * If they allow it, the server learns this phone's push address for that one question. When the
 * answer comes and the app isn't there to take it, the server keeps it and tells the phone.
 * The other half is supabase/functions/_shared/waiting.ts.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Application from "expo-application";
import Constants from "expo-constants";
import { uuid } from "expo-modules-core";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";

import { SUPABASE_URL } from "@/lib/supabase";

const KEY = "pd-ask-waiting";
/** The first iPhone build with Apple's push permission. Older ones get this code too, over the air. */
const FIRST_BUILD = 31;
/** The server gives up on an answer before this. */
const GIVE_UP_MS = 160_000;
const POLL_MS = 3000;

/** A question whose answer may be waiting on the server. */
export type Waiting = { ticket: string; question: string; at: number };

const canPush = () =>
  Platform.OS === "ios" && Number(Application.nativeBuildVersion ?? 0) >= FIRST_BUILD;

/** Goes with the question. Null where there's no push. */
export const newTicket = (): string | null => (canPush() ? uuid.v4().toLowerCase() : null);

function call(body: Record<string, unknown>, signal?: AbortSignal): Promise<Response> {
  return fetch(`${SUPABASE_URL}/functions/v1/ask-answer`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
}

// Questions whose answer has come or isn't wanted, for a reader slow to answer the permission question.
const finished = new Set<string>();
/** The ones the server has this phone's address for. */
const told = new Set<string>();

/** Asks to notify if they've never been asked, then leaves this phone's address. Never throws. */
export async function tellMeLater(ticket: string, question: string): Promise<void> {
  try {
    let { granted, status } = await Notifications.getPermissionsAsync();
    if (status === "undetermined") {
      ({ granted, status } = await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowSound: true, allowBadge: false },
      }));
    }
    if (!granted || finished.has(ticket)) return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data: phone } = await Notifications.getExpoPushTokenAsync({ projectId });
    if (finished.has(ticket)) return;
    const waiting: Waiting = { ticket, question, at: Date.now() };
    await AsyncStorage.setItem(KEY, JSON.stringify(waiting));
    told.add(ticket);
    const res = await call({ ticket, phone });
    if (!res.ok || finished.has(ticket)) await letGo(ticket);
  } catch {
    // No notification, then. The answer still comes if they stay.
  }
}

/** The app has the answer, or the reader doesn't want it: nothing needs keeping. */
export async function letGo(ticket: string): Promise<void> {
  finished.add(ticket);
  const kept = (await waitingNow())?.ticket === ticket;
  // Not if a newer question has taken its place.
  if (kept) await AsyncStorage.removeItem(KEY).catch(() => {});
  if (kept || told.delete(ticket)) await call({ ticket, done: true }).catch(() => {});
}

export async function waitingNow(): Promise<Waiting | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Waiting) : null;
  } catch {
    return null;
  }
}

/**
 * The answer the server kept, as `ask` sent it, or null if it has none. Waits while it is
 * still being written. Offline, it is left there for another try.
 */
export async function collect({ ticket, at }: Waiting, signal?: AbortSignal): Promise<unknown> {
  while (!signal?.aborted) {
    const res = await call({ ticket }, signal).catch(() => null);
    if (!res) return null;
    const body = await res.json().catch(() => null);
    const writing = res.ok && body?.waiting === true;
    if (!writing || Date.now() - at > GIVE_UP_MS) {
      if (res.ok || res.status === 404) await letGo(ticket);
      return res.ok && !writing ? body : null;
    }
    await new Promise((done) => setTimeout(done, POLL_MS));
  }
  return null;
}

/** Opens Ask from a tapped "Your answer is ready", unless the page they left still has the question. */
export function useAnswerReady(live: () => boolean) {
  const router = useRouter();
  const tapped = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (tapped?.notification.request.content.data?.answer !== true) return;
    Notifications.clearLastNotificationResponse();
    void waitingNow().then((w) => {
      if (w && !live()) router.navigate("/ask");
    });
  }, [tapped, router, live]);
}
