import type { SuttaSlug } from "@plain-dharma/content";

import { useAudio } from "@/audio/AudioProvider";
import { useLocale } from "@/i18n/LocaleContext";

import { usePlayer } from "./PlayerSheet";

/** Carries on if this talk is the one loaded. Otherwise the six start here. */
export function useListen() {
  const { locale } = useLocale();
  const { current, play, playFrom } = useAudio();
  const { openPlayer } = usePlayer();
  return (talk: SuttaSlug, at?: string) => {
    if (current?.slug === talk && current.locale === locale) play();
    else void playFrom(locale, talk, at);
    openPlayer();
  };
}
