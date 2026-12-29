import { usePathname } from "expo-router";
import * as Updates from "expo-updates";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { useAudio } from "@/audio/AudioProvider";
import { isRecordingSession } from "@/audio/recording-session";

/** An update that arrives later than this after the app opens waits for the next time it opens. */
const OPENING_MS = 20_000;
/** Opening the app fresh looks for an update. Coming back to it does too, but not more often than this. */
const CHECK_EVERY_MS = 60 * 60_000;
/** Pages where a reader has nothing to lose. Not Ask, which may hold a question or an answer. */
const CALM = ["/", "/read", "/listen", "/more"];

/** Whether to offer the update that has been downloaded, and a way to put it off. */
export function useUpdateOffer(): { offered: boolean; later: () => void } {
  const { isUpdatePending, downloadedUpdate } = Updates.useUpdates();
  const { isPlaying } = useAudio();
  const path = usePathname();
  const [opening, setOpening] = useState(true);
  const [offered, setOffered] = useState(false);
  const putOff = useRef<string | null>(null);
  const checkedAt = useRef(0);
  const id = downloadedUpdate?.updateId ?? "rollback";

  useEffect(() => {
    checkedAt.current = Date.now();
    let timer = setTimeout(() => setOpening(false), OPENING_MS);
    let away = false;
    const sub = AppState.addEventListener("change", (now) => {
      if (now === "background") away = true;
      if (now !== "active" || !away) return;
      away = false;
      clearTimeout(timer);
      setOpening(true);
      timer = setTimeout(() => setOpening(false), OPENING_MS);
      if (!Updates.isEnabled || Date.now() - checkedAt.current < CHECK_EVERY_MS) return;
      checkedAt.current = Date.now();
      Updates.checkForUpdateAsync()
        .then((found) => (found.isAvailable || found.isRollBackToEmbedded ? Updates.fetchUpdateAsync() : null))
        .catch(() => {}); // Offline, say. The next opening tries again.
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);

  const good =
    isUpdatePending && opening && !isPlaying && CALM.includes(path) && !isRecordingSession();
  useEffect(() => {
    // Once up, it stays until the reader answers.
    if (good && putOff.current !== id) setOffered(true);
  }, [good, id]);

  return {
    offered,
    later: () => {
      putOff.current = id;
      setOffered(false);
    },
  };
}
