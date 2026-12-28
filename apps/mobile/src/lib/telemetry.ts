/**
 * What gets used in the app, for the daily report. Rows go to `app_events` in our own
 * Supabase, with the install's random analytics id and never the account: the request
 * carries only the public key, even when the reader is signed in.
 *
 * Only names of things. Never what someone asked, wrote or highlighted. The table refuses
 * free text as well (supabase/migrations/20261228130000_app_events.sql).
 */

import Constants from "expo-constants";
import { AppState } from "react-native";

import { getClientId } from "./analytics";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabase";

type Name =
  | "open"
  | "screen"
  | "finished"
  | "listen"
  | "highlight"
  | "note"
  | "sign_in"
  | "ask"
  | "error";

const ENABLED = !__DEV__ && Boolean(SUPABASE_URL) && Boolean(SUPABASE_KEY);

/** Never throws, and nothing waits for it. Without a connection the event is lost. */
export function track(name: Name, slug?: string, detail?: string): void {
  if (!ENABLED) return;
  void (async () => {
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/app_events`, {
        method: "POST",
        headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          install: await getClientId(),
          name,
          slug: slug?.toLowerCase().slice(0, 80),
          detail: detail?.replace(/[^A-Za-z0-9 ._-]/g, "").slice(0, 40),
          app_version: Constants.expoConfig?.version,
        }),
      });
    } catch {
      // It must never get in the reader's way.
    }
  })();
}

/** Coming back after this long counts as opening the app again. */
const AWAY_MS = 30 * 60_000;

/** Opening the app, and errors. Called once, as the app starts. */
export function startTelemetry(): void {
  if (!ENABLED) return;
  track("open");
  let left = Date.now();
  AppState.addEventListener("change", (state) => {
    if (state === "background") left = Date.now();
    else if (state === "active" && Date.now() - left > AWAY_MS) {
      left = Date.now();
      track("open");
    }
  });

  const before = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error, fatal) => {
    // The kind of error, not its message, which could hold a reader's words.
    const kind = error instanceof Error ? error.name : "unknown";
    track("error", undefined, `${fatal ? "crash" : "error"} ${kind}`);
    // A crash closes the app at once, so give the report a second to leave.
    if (fatal) setTimeout(() => before(error, fatal), 1000);
    else before(error, fatal);
  });
}
