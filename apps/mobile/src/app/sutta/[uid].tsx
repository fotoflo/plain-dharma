import { canNarrate } from "@plain-dharma/content/narration";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { reference } from "@/ai-preview/ask";
import { fetchSutta, spansOf, type Span, type SuttaText } from "@/ai-preview/suttaText";
import { AskTalk } from "@/components/AskTalk";
import { DecorativeBackground } from "@/components/DecorativeBackground";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SolidButton, useSheet } from "@/components/Sheet";
import { TalkMenu, type TalkSheet } from "@/components/TalkMenu";
import { Txt } from "@/components/Txt";
import { useStrings } from "@/i18n/strings";
import { highlightWash } from "@/marginalia/colors";
import { useReadingPrefs } from "@/theme/ReadingPrefsContext";
import { useTheme } from "@/theme/ThemeContext";
import { BASE_FONT_SIZE, CONTRAST_BG, CONTRAST_INK, readerFonts } from "@/theme/tokens";

/** A whole sutta we haven't put in our own words, opened at the words in `find`. */
export default function SuttaTextScreen() {
  const { uid, find: opened } = useLocalSearchParams<{ uid: string; find?: string }>();
  // The words to show: the ones it was opened at, then any an answer pointed to.
  const [find, setFind] = useState(opened);
  const { theme, palette } = useTheme();
  const { scale, contrast, font } = useReadingPrefs();
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const s = useStrings().app;
  const sheet = useSheet<TalkSheet>();

  // Undefined while it loads, null if it couldn't be had.
  const [sutta, setSutta] = useState<SuttaText | null | undefined>(undefined);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let gone = false;
    void fetchSutta(uid).then((text) => {
      if (!gone) setSutta(text);
    });
    return () => {
      gone = true;
    };
  }, [uid, tries]);

  const found = useMemo(
    () => (sutta && find ? spansOf(sutta.paragraphs, find) : []),
    [sutta, find],
  );

  const scroll = useRef<ScrollView>(null);
  const byHand = useRef(false);
  const places = useRef<{ y: number; height: number }[]>([]);
  const goTo = (span: Span, animated: boolean) => {
    const { y, height } = places.current[span.paragraph];
    const length = sutta?.paragraphs[span.paragraph].length ?? 1;
    // Near the start, it's on the screen with the title above it.
    const near = y + height * (span.end / length) < screen.height * 0.75;
    scroll.current?.scrollTo({ y: near ? 0 : y + height * (span.start / length) - 120, animated });
  };
  const show = (words: string) => {
    const [span] = sutta ? spansOf(sutta.paragraphs, words) : [];
    if (!span) return;
    setFind(words);
    goTo(span, true);
  };
  const size = BASE_FONT_SIZE * scale;
  const text = {
    fontFamily: readerFonts(font, "en").body,
    fontSize: size,
    lineHeight: size * 1.7,
  };

  return (
    <View style={{ flex: 1, backgroundColor: CONTRAST_BG[theme][contrast] ?? palette.bg }}>
      <DecorativeBackground />
      <ScreenHeader back={s.back} onMenu={() => sheet.open("menu")} />
      <ScrollView
        ref={scroll}
        onScrollBeginDrag={() => {
          byHand.current = true;
        }}
        contentContainerStyle={{
          paddingTop: 22,
          paddingHorizontal: 24,
          paddingBottom: insets.bottom + 48,
        }}
      >
        <Txt size={17} accent>
          {reference(uid)}
        </Txt>
        {sutta === undefined ? (
          <ActivityIndicator color={palette.accent} style={styles.waiting} />
        ) : sutta === null ? (
          <View style={styles.trouble}>
            <Txt size={19} leading={1.45}>
              Couldn’t open this sutta. Check your internet connection.
            </Txt>
            <SolidButton
              label="Try again"
              onPress={() => {
                setSutta(undefined);
                setTries((n) => n + 1);
              }}
            />
          </View>
        ) : (
          <>
            <Txt size={36} leading={1.12} bold accessibilityRole="header" style={styles.title}>
              {sutta.title}
            </Txt>
            <Txt size={17} dim={0.75} style={styles.by}>
              {sutta.source === "sujato" ? "Translated by Bhikkhu Sujato" : "Plain Dharma"}
            </Txt>
            {sutta.paragraphs.map((p, i) => {
              const span = found.find((f) => f.paragraph === i);
              return (
                <Txt
                  key={i}
                  selectable
                  color={CONTRAST_INK[theme][contrast]}
                  onLayout={(e) => {
                    places.current[i] = e.nativeEvent.layout;
                    // Text above can still grow as it is measured, so land again if it moves.
                    if (span && span === found[0] && !byHand.current) goTo(span, false);
                  }}
                  style={[text, styles.paragraph]}
                >
                  {span ? (
                    <>
                      {p.slice(0, span.start)}
                      <Text style={{ backgroundColor: highlightWash("amber", theme) }}>
                        {p.slice(span.start, span.end)}
                      </Text>
                      {p.slice(span.end)}
                    </>
                  ) : (
                    p
                  )}
                </Txt>
              );
            })}
            <AskTalk onPress={() => sheet.open("ask")} />
          </>
        )}
      </ScrollView>
      <TalkMenu
        sheet={sheet}
        id={uid}
        title={sutta?.title}
        narrate={!!sutta && canNarrate(sutta.paragraphs)}
        onPassage={show}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  waiting: { marginTop: 48 },
  trouble: { marginTop: 16, gap: 18 },
  title: { marginTop: 2, marginBottom: 6 },
  by: { marginBottom: 20 },
  paragraph: { marginBottom: 18 },
});
