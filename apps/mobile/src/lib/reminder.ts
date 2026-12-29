/**
 * The daily reading's notification. The phone schedules it: no account, no
 * server, and nothing leaves the phone.
 *
 * Each day has its own talk, so each is scheduled as its own notification. iOS
 * keeps only the soonest 64 per app, so we set the next DAYS and top them up
 * whenever the app opens. Someone who never opens it stops hearing from it.
 */

import type { Locale } from "@plain-dharma/content";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect, useSyncExternalStore } from "react";
import { AppState, Platform } from "react-native";

import { readingCard, readingFor } from "@/content/readings";
import { isTalkSlug } from "@/content/talk";
import { useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";

const KEY = "pd-reading-reminder";
const CHANNEL = "daily-reading";
const ID_PREFIX = "reading-";
const DAYS = 60;

export type ReminderTime = { hour: number; minute: number };
type Permission = "unknown" | "granted" | "denied";
type State = { time: ReminderTime | null; permission: Permission };

let state: State = { time: null, permission: "unknown" };
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

const loaded = AsyncStorage.getItem(KEY)
  .then((raw) => {
    const t = raw ? (JSON.parse(raw) as Partial<ReminderTime>) : null;
    if (t && Number.isInteger(t.hour) && Number.isInteger(t.minute)) set({ time: t as ReminderTime });
  })
  .catch(() => {});

function keep(p: Notifications.NotificationPermissionsStatus): Permission {
  const permission = p.granted ? "granted" : p.status === "denied" ? "denied" : "unknown";
  if (permission !== state.permission) set({ permission });
  return permission;
}

/** Asks for permission if need be. False when the reader has said no. */
export async function turnOnReminder(time: ReminderTime): Promise<boolean> {
  const answer = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  if (keep(answer) !== "granted") return false;
  set({ time });
  await AsyncStorage.setItem(KEY, JSON.stringify(time)).catch(() => {});
  return true;
}

export function turnOffReminder() {
  set({ time: null });
  AsyncStorage.removeItem(KEY).catch(() => {});
}

/** `time` is null when no reminder will arrive, also when iOS is blocking it. */
export function useReminder(): { time: ReminderTime | null; blocked: boolean } {
  const s = useSyncExternalStore(subscribe, () => state);
  const blocked = s.permission === "denied";
  return { time: blocked ? null : s.time, blocked };
}

export function atTime({ hour, minute }: ReminderTime, day = new Date()): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
}

/** In the phone's own style, 12 or 24 hours, like the time picker. */
export const formatTime = (time: ReminderTime) =>
  atTime(time)
    .toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    // iOS puts a narrow space before AM and PM, which the book face runs together.
    .replace(/\u202f/g, " ");

type Wording = { locale: Locale; title: string; toDisplay: (text: string) => string };

async function schedule(time: ReminderTime | null, words: Wording, stale: () => boolean) {
  const wanted = new Set<string>();
  if (time) {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: words.title,
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const now = new Date();
    for (let i = 0; wanted.size < DAYS; i++) {
      const date = atTime(time, new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
      if (date <= now) continue;
      if (stale()) return;
      const slug = readingFor(words.locale, date);
      const { title, teaser } = readingCard(words.locale, slug);
      const [year, month, day] = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
      // A day keeps its identifier, so setting it again replaces it.
      const identifier = `${ID_PREFIX}${year}-${month}-${day}`;
      wanted.add(identifier);
      await Notifications.scheduleNotificationAsync({
        identifier,
        content: {
          title: words.title,
          body: words.toDisplay(`${title}\n${teaser}`),
          sound: true,
          data: { reading: slug },
        },
        // On iOS, by the clock on the wall, so it stays at 8:00 after a flight.
        trigger:
          Platform.OS === "ios"
            ? {
                type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
                year,
                month,
                day,
                hour: time.hour,
                minute: time.minute,
              }
            : { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
      });
    }
  }
  for (const { identifier } of await Notifications.getAllScheduledNotificationsAsync()) {
    if (stale()) return;
    if (identifier.startsWith(ID_PREFIX) && !wanted.has(identifier)) {
      await Notifications.cancelScheduledNotificationAsync(identifier);
    }
  }
}

// One at a time, and a newer request ends the one before it.
let latest = 0;
let queue: Promise<void> = Promise.resolve();
function reschedule(time: ReminderTime | null, words: Wording) {
  const mine = ++latest;
  const stale = () => mine !== latest;
  queue = queue.then(() => (stale() ? undefined : schedule(time, words, stale))).catch(() => {});
}

Notifications.setNotificationHandler({
  handleNotification: async ({ request }) => {
    // An answer that is ready shows up on the page by itself if the app is open.
    const show = request.content.data?.answer !== true;
    return {
      shouldShowBanner: show,
      shouldShowList: show,
      shouldPlaySound: false,
      shouldSetBadge: false,
    };
  },
});

/** Keeps the schedule full, and opens the talk a tapped notification is for. */
export function useReadingReminder() {
  const router = useRouter();
  const { locale } = useLocale();
  const { toDisplay } = useZhConvert();
  const title = useStrings().app.todaysReading;
  const time = useSyncExternalStore(subscribe, () => state.time);

  useEffect(() => {
    const fill = async () => {
      await loaded;
      const permission = keep(await Notifications.getPermissionsAsync());
      if (permission === "granted") reschedule(state.time, { locale, title, toDisplay });
    };
    void fill().catch(() => {});
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") void fill().catch(() => {});
    });
    return () => sub.remove();
  }, [time, locale, title, toDisplay]);

  const tapped = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const id = tapped?.notification.request.content.data?.reading;
    if (typeof id !== "string") return;
    Notifications.clearLastNotificationResponse();
    // Older notifications name a passage instead of a talk.
    const slug = isTalkSlug(id) ? id : readingFor(locale, new Date());
    router.navigate({ pathname: "/[slug]", params: { slug, daily: "1" } });
  }, [tapped, router, locale]);
}
