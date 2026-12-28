import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DecorativeBackground } from "@/components/DecorativeBackground";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { ReminderSheet } from "@/components/ReminderSheet";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SheetRow, SolidButton, useSheet } from "@/components/Sheet";
import { Txt } from "@/components/Txt";
import { getReading, readingFor } from "@/content/readings";
import { getTalkHeader } from "@/content/talk";
import { EnglishOnly, useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { formatTime, useReminder } from "@/lib/reminder";
import { useReadingPrefs } from "@/theme/ReadingPrefsContext";
import { useTheme } from "@/theme/ThemeContext";
import { CONTRAST_BG } from "@/theme/tokens";

/** One day's reading: from the card on Home, or a tapped notification. */
export default function ReadingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { locale } = useLocale();
  // A notification sent before the reader switched to Chinese can be for a
  // reading that has only English.
  if (!getReading(locale, id) && getReading("en", id)) {
    return (
      <EnglishOnly>
        <Reading id={id} />
      </EnglishOnly>
    );
  }
  return <Reading id={id} />;
}

function Reading({ id }: { id: string }) {
  const { theme, palette } = useTheme();
  const { contrast } = useReadingPrefs();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { locale } = useLocale();
  const { toDisplay } = useZhConvert();
  const s = useStrings().app;
  const sheet = useSheet<"reminder">();
  const { time } = useReminder();

  // An older notification can name a reading that is gone.
  const reading = getReading(locale, id) ?? readingFor(locale, new Date());
  const title = toDisplay(getTalkHeader(locale, reading.slug).title);
  const talk = `/${reading.slug}?at=${encodeURIComponent(reading.sectionId)}` as Href;

  return (
    <View style={{ flex: 1, backgroundColor: CONTRAST_BG[theme][contrast] ?? palette.bg }}>
      <DecorativeBackground />
      <ScreenHeader back={s.back} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 40 }]}
      >
        <Txt size={26} bold accessibilityRole="header">
          {s.dailyReading}
        </Txt>
        <Txt size={17} dim={0.75} style={styles.from}>
          {s.fromTalk.replace("{title}", title)}
        </Txt>

        <MarkdownRenderer>{toDisplay(reading.markdown)}</MarkdownRenderer>

        <View style={styles.end}>
          <SolidButton label={s.wholeTalk} onPress={() => router.push(talk)} />
          <SheetRow
            icon="notifications-outline"
            label={s.dailyReminder}
            value={time ? formatTime(time) : s.off}
            onPress={() => sheet.open("reminder")}
            last
          />
        </View>
      </ScrollView>
      <ReminderSheet sheet={sheet} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { backgroundColor: "transparent" },
  page: { paddingTop: 22, paddingHorizontal: 24 },
  from: { marginTop: 4, marginBottom: 4 },
  end: { marginTop: 16, gap: 12 },
});
