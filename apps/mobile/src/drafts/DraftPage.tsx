import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DecorativeBackground } from "@/components/DecorativeBackground";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SolidButton } from "@/components/Sheet";
import { Txt } from "@/components/Txt";
import { useReadingPrefs } from "@/theme/ReadingPrefsContext";
import { useTheme } from "@/theme/ThemeContext";
import { CONTRAST_BG } from "@/theme/tokens";

import { draftReference, draftWebUrl, fetchDraft, type DraftText } from "./api";
import { Credits, Disclosure, PressText } from "./Disclosure";

/** One AI draft, with the mark above and below it. Needs a connection the first time. */
export function DraftPage({ uid }: { uid: string }) {
  const { theme, palette } = useTheme();
  const { contrast } = useReadingPrefs();
  const insets = useSafeAreaInsets();
  // Undefined while it loads, null if it couldn't be had.
  const [draft, setDraft] = useState<DraftText | null | undefined>(undefined);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let gone = false;
    void fetchDraft(uid).then((d) => {
      if (!gone) setDraft(d);
    });
    return () => {
      gone = true;
    };
  }, [uid, tries]);

  const body = draft
    ? draft.passages.map((p) => (p.heading ? `## ${p.heading}\n\n${p.en}` : p.en)).join("\n\n")
    : "";

  return (
    <View style={{ flex: 1, backgroundColor: CONTRAST_BG[theme][contrast] ?? palette.bg }}>
      <DecorativeBackground />
      <ScreenHeader back="AI drafts" backTo="/drafts" />
      <ScrollView
        contentContainerStyle={{
          paddingTop: 22,
          paddingHorizontal: 24,
          paddingBottom: insets.bottom + 48,
        }}
      >
        <Txt size={17} accent>
          {draft ? `${draft.paliName} · ` : ""}
          {draftReference(uid)}
        </Txt>
        {draft === undefined ? (
          <ActivityIndicator color={palette.accent} style={styles.waiting} />
        ) : draft === null ? (
          <View style={styles.trouble}>
            <Txt size={19} leading={1.45}>
              Couldn’t open this draft. Check your internet connection.
            </Txt>
            <SolidButton
              label="Try again"
              onPress={() => {
                setDraft(undefined);
                setTries((n) => n + 1);
              }}
            />
          </View>
        ) : (
          <>
            <Txt size={36} leading={1.12} bold accessibilityRole="header" style={styles.title}>
              {draft.title}
            </Txt>
            <Txt size={17} dim={0.75} italic>
              {draft.subtitle}
            </Txt>
            <Disclosure />
            <Credits credits={draft.credits} />
            <View style={styles.body}>
              <MarkdownRenderer>{body}</MarkdownRenderer>
            </View>
            <Disclosure compact />
            <View style={styles.web}>
              <PressText onPress={() => void Linking.openURL(draftWebUrl(uid))}>
                Compare with the Pāli and Sujato on the website
              </PressText>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  waiting: { marginTop: 48 },
  trouble: { marginTop: 16, gap: 18 },
  title: { marginTop: 2, marginBottom: 6 },
  body: { marginTop: 20 },
  web: { marginTop: 18 },
});
