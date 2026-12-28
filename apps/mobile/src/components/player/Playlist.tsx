import { Ionicons } from "@expo/vector-icons";
import { getMeta, SUTTAS } from "@plain-dharma/content";
import { Pressable, StyleSheet, View } from "react-native";

import { useAudio } from "@/audio/AudioProvider";
import { useDownloads } from "@/audio/DownloadsProvider";
import { formatTime, sectionDuration, talkMinutes } from "@/audio/manifest";
import { ProgressLine } from "@/components/Sheet";
import { Txt } from "@/components/Txt";
import { useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { useTheme } from "@/theme/ThemeContext";
import { useBigText } from "@/theme/useBigText";

/** The six talks. The one that's playing opens to show its sections. */
export function Playlist({ onOpenTalk }: { onOpenTalk?: (y: number) => void }) {
  const { palette } = useTheme();
  const { locale: appLocale } = useLocale();
  const { toDisplay } = useZhConvert();
  const s = useStrings().app;
  const { sections, current, index, speed, playFrom } = useAudio();
  const locale = current?.locale ?? appLocale;
  const bigText = useBigText();

  return SUTTAS.map((slug) => {
    const on = current?.slug === slug;
    const minutes = talkMinutes(locale, slug);
    return (
      <View
        key={slug}
        onLayout={(e) => {
          if (on) onOpenTalk?.(e.nativeEvent.layout.y);
        }}
      >
        <Pressable
          onPress={() => void playFrom(locale, slug)}
          accessibilityRole="button"
          accessibilityState={{ expanded: on }}
          style={[styles.talk, bigText && styles.stacked, { borderColor: palette.sheetLine }]}
        >
          <Txt size={19} bold accent={on} style={bigText ? null : styles.fill}>
            {toDisplay(getMeta(locale, slug).title)}
          </Txt>
          {minutes ? (
            <Txt size={16} accent={on} dim={0.8}>
              {s.minutes.replace("{n}", String(minutes))}
            </Txt>
          ) : null}
        </Pressable>
        {on
          ? sections.map((sec, i) => {
              const [talk, id] = sec.id.split("--");
              if (talk !== slug || id === "title") return null;
              return (
                <Pressable
                  key={sec.id}
                  onPress={() => void playFrom(locale, slug, id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: i === index }}
                  style={[styles.section, { borderColor: palette.sheetLine }]}
                >
                  <Txt accent={i === index} style={styles.fill}>
                    {toDisplay(sec.title)}
                  </Txt>
                  <Txt size={16} accent={i === index} dim={0.8} style={styles.tabular}>
                    {formatTime(sectionDuration(sec, speed))}
                  </Txt>
                </Pressable>
              );
            })
          : null}
      </View>
    );
  });
}

/** Saves all six talks to the phone. Starts at once: nothing is asked for first. */
export function SaveOffline() {
  const { palette } = useTheme();
  const { locale } = useLocale();
  const s = useStrings();
  const { downloaded, busyLocale, progress, error, download } = useDownloads();

  if (downloaded[locale]) {
    return (
      <View style={styles.offline} accessibilityLiveRegion="polite">
        <Ionicons name="checkmark" size={22} color={palette.link} />
        <Txt size={19}>{s.app.savedOffline}</Txt>
      </View>
    );
  }
  if (busyLocale === locale) {
    const { done, total } = progress ?? { done: 0, total: 0 };
    return (
      <View style={styles.downloading} accessibilityLiveRegion="polite">
        <View style={styles.downloadLine}>
          <Txt>{s.app.downloadingNarration}</Txt>
          {total > 0 ? (
            <Txt dim={0.8}>
              {s.app.countOf.replace("{done}", String(done)).replace("{total}", String(total))}
            </Txt>
          ) : null}
        </View>
        <ProgressLine value={total > 0 ? done / total : 0} />
      </View>
    );
  }
  return (
    <Pressable onPress={() => void download(locale)} accessibilityRole="button" style={styles.offline}>
      <Ionicons name="arrow-down-circle-outline" size={22} color={palette.link} />
      <Txt size={error ? 17 : 19} style={styles.fill}>
        {error ? s.app.downloadFailed : s.audio.downloadForOffline}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  tabular: { fontVariant: ["tabular-nums"] },
  talk: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  stacked: { flexDirection: "column", alignItems: "stretch", gap: 2, paddingVertical: 12 },
  section: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    paddingLeft: 18,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  offline: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 56 },
  downloading: { paddingTop: 14, paddingBottom: 12, gap: 10 },
  downloadLine: { flexDirection: "row", justifyContent: "space-between" },
});
