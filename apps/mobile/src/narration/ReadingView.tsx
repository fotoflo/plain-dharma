/**
 * The page a narrator reads from. The lit paragraph is the one being recorded;
 * a tap anywhere moves on. The light goes out while the app is not recording
 * (the countdown, and the moment between sections), so a lit paragraph always
 * means the mic is on.
 */

import { useEffect, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { useReadingPrefs } from "@/theme/ReadingPrefsContext";
import { useTheme } from "@/theme/ThemeContext";
import { FONTS, READING_SCALE, readerFonts } from "@/theme/tokens";

import { Button, KeepAwake, LevelMeter } from "./ui";
import type { Line, RecorderPhase } from "./useNarrationRecorder";

export function ReadingView({
  lines,
  index,
  phase,
  count,
  level,
  onNext,
  onAgain,
  onStop,
}: {
  lines: Line[];
  index: number;
  phase: RecorderPhase;
  count: number;
  level: number;
  onNext: () => void;
  onAgain: () => void;
  onStop: () => void;
}) {
  const { palette } = useTheme();
  const { size, font } = useReadingPrefs();
  const { locale } = useLocale();
  const { toDisplay } = useZhConvert();
  const insets = useSafeAreaInsets();
  const s = useStrings().narrate;
  const scroll = useRef<ScrollView>(null);
  const tops = useRef<Record<number, number>>({});
  const fonts = readerFonts(font, locale);
  const type = 22 * READING_SCALE[size];
  const rolling = phase === "recording";
  const last = index === lines.length - 1;

  useEffect(() => {
    scroll.current?.scrollTo({ y: Math.max(0, (tops.current[index] ?? 0) - 40), animated: true });
  }, [index]);

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, paddingTop: insets.top }}>
      <KeepAwake />
      <View style={styles.status}>
        <View style={[styles.dot, { backgroundColor: rolling ? "#c0392b" : palette.divider }]} />
        <View style={{ flex: 1 }}>
          <LevelMeter db={rolling ? level : -160} />
        </View>
        <Text style={{ color: palette.ink, opacity: 0.6, fontVariant: ["tabular-nums"] }}>
          {index + 1} / {lines.length}
        </Text>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: 280 }}>
        <Pressable onPress={onNext} style={styles.page} accessible={false}>
          {lines.map((l, i) => {
            const lit = rolling && i === index;
            return (
              <Text
                key={l.paragraph.id}
                onLayout={(e) => {
                  tops.current[i] = e.nativeEvent.layout.y;
                }}
                style={{
                  color: palette.ink,
                  opacity: lit ? 1 : 0.35,
                  fontFamily: l.paragraph.heading ? fonts.bold : fonts.body,
                  fontWeight: l.paragraph.heading ? fonts.boldWeight : undefined,
                  fontSize: type,
                  lineHeight: type * 1.6,
                }}
              >
                {toDisplay(l.paragraph.text)}
              </Text>
            );
          })}
        </Pressable>
      </ScrollView>

      {phase === "countdown" ? (
        <View style={styles.count} pointerEvents="none" accessibilityLiveRegion="assertive">
          <Text style={{ color: palette.accent, fontFamily: FONTS.serifBold, fontSize: 96 }}>
            {count}
          </Text>
        </View>
      ) : null}

      <View
        style={[
          styles.bar,
          { paddingBottom: insets.bottom + 12, backgroundColor: palette.bg, borderColor: palette.divider },
        ]}
      >
        <Text style={[styles.hint, { color: palette.ink, fontFamily: FONTS.serif }]}>
          {phase === "saving" ? s.saving : phase === "countdown" ? s.getReady : s.tapHint}
        </Text>
        <Button label={last ? s.finish : s.next} kind="solid" onPress={onNext} disabled={!rolling} />
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Button label={s.again} onPress={onAgain} disabled={!rolling} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label={s.stop} onPress={onStop} disabled={!rolling && phase !== "countdown"} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 24, paddingVertical: 12 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  page: { paddingHorizontal: 24, paddingTop: 12, gap: 24 },
  count: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 10,
  },
  hint: { textAlign: "center", fontSize: 14, opacity: 0.7 },
  row: { flexDirection: "row", gap: 10 },
});
