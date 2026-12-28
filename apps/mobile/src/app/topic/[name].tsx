import { Redirect, useLocalSearchParams, type Href } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AI_PREVIEW } from "@/ai-preview/flag";
import { DRAFTS } from "@/ai-preview/sampleDrafts";
import { DecorativeBackground } from "@/components/DecorativeBackground";
import { PlayerBar } from "@/components/player/PlayerBar";
import { ScreenHeader } from "@/components/ScreenHeader";
import { LinkRow, SuttaRow } from "@/components/SuttaRow";
import { Txt } from "@/components/Txt";
import { isAbout, talksAbout, topicLabel } from "@/content/topics";
import { useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { useTheme } from "@/theme/ThemeContext";

/** Every sutta in one category, or with one tag. */
export default function TopicScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { locale } = useLocale();
  const { toDisplay } = useZhConvert();
  const s = useStrings().app;
  const talks = talksAbout(name);
  const drafts = AI_PREVIEW ? DRAFTS.filter((d) => isAbout(d, name)) : [];
  if (talks.length + drafts.length === 0) return <Redirect href="/" />;

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <DecorativeBackground />
      <ScreenHeader back={s.back} />
      <ScrollView
        contentContainerStyle={{
          paddingTop: 22,
          paddingBottom: insets.bottom + 48,
          paddingHorizontal: 24,
        }}
      >
        <Txt size={34} leading={1.15} bold accessibilityRole="header" style={styles.title}>
          {toDisplay(topicLabel(locale, name))}
        </Txt>
        {talks.map((slug) => (
          <SuttaRow key={slug} slug={slug} />
        ))}
        {drafts.length > 0 ? (
          <Txt size={17} accent accessibilityRole="header" style={styles.heading}>
            AI drafts, not reviewed
          </Txt>
        ) : null}
        {drafts.map((d) => (
          <LinkRow key={d.id} href={`/draft/${d.id}` as Href} style={styles.draft}>
            <View style={styles.fill}>
              <Txt size={20} leading={1.2}>
                {d.title}
              </Txt>
              <Txt size={16} dim={0.75}>
                {d.line}
              </Txt>
            </View>
          </LinkRow>
        ))}
      </ScrollView>
      <PlayerBar bottomInset={insets.bottom} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  title: { marginBottom: 8 },
  heading: { marginTop: 26 },
  draft: { minHeight: 72, paddingVertical: 12 },
});
