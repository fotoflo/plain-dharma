import { getSuttasInOrder, SUTTAS, type SuttaSlug } from "@plain-dharma/content";
import { CLOSING, DROPS, PREFACE } from "@plain-dharma/content/drops";
import { getStrings } from "@plain-dharma/content/strings";
import { Link, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { AI_PREVIEW } from "@/ai-preview/flag";
import { FindSutta } from "@/ai-preview/FindSutta";
import { DecorativeBackground } from "@/components/DecorativeBackground";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useSheet } from "@/components/Sheet";
import { TalkMenu, type TalkSheet } from "@/components/TalkMenu";
import { getSuttaMarkdown } from "@/content/markdown";
import { useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useTabBarInset, useTabBarScroll } from "@/navigation/TabBar";
import { useReadingPrefs } from "@/theme/ReadingPrefsContext";
import { useTheme } from "@/theme/ThemeContext";
import { CONTRAST_BG, CONTRAST_INK, FONTS } from "@/theme/tokens";

function paragraphs(text: string): string[] {
  return text
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

// Combined reading of all six talks (mirrors the web ReadView): preface,
// per-sutta header + body + editorial drop, then a closing.
export default function ReadScreen() {
  return AI_PREVIEW ? <FindSutta /> : <ReadAllSix />;
}

function ReadAllSix() {
  const { theme, palette } = useTheme();
  const { contrast, font } = useReadingPrefs();
  const menu = useSheet<TalkSheet>();
  const router = useRouter();
  // The menu acts on the talk on screen, found when it opens.
  const [talk, setTalk] = useState<SuttaSlug>(SUTTAS[0]);
  const tops = useRef<Partial<Record<SuttaSlug, number>>>({});
  const scrolled = useRef(0);
  const viewHeight = useRef(0);
  const openMenu = () => {
    // The talk a third of the way down the page, where people read.
    const y = scrolled.current + viewHeight.current / 3;
    setTalk(SUTTAS.findLast((slug) => (tops.current[slug] ?? Infinity) <= y) ?? SUTTAS[0]);
    menu.open("menu");
  };
  const onScroll = useTabBarScroll();
  const tabBarInset = useTabBarInset();
  const { locale } = useLocale();
  const { toDisplay } = useZhConvert();
  const s = getStrings(locale).read;
  const suttas = getSuttasInOrder(locale);

  const screenBg = CONTRAST_BG[theme][contrast] ?? palette.bg;
  const ink = CONTRAST_INK[theme][contrast];
  const editorialFont = font === "accessible" ? FONTS.accessibleItalic : FONTS.serifItalic;

  return (
    <View style={{ flex: 1, backgroundColor: screenBg }}>
      <DecorativeBackground />
      <ScreenHeader onMenu={openMenu} />
      <ScrollView
        style={{ backgroundColor: "transparent" }}
        onScroll={(e) => {
          scrolled.current = e.nativeEvent.contentOffset.y;
          onScroll(e);
        }}
        onLayout={(e) => {
          viewHeight.current = e.nativeEvent.layout.height;
        }}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingTop: 24,
          paddingBottom: tabBarInset + 24,
          paddingHorizontal: 24,
        }}
      >
        <Text style={[styles.kicker, { color: palette.link }]}>
          {toDisplay(s.kicker).toUpperCase()}
        </Text>
        <Text style={[styles.h1, { color: ink, fontFamily: FONTS.serifBold }]}>
          {toDisplay(s.h1)}
        </Text>
        <Text style={[styles.lead, { color: ink, fontFamily: editorialFont }]}>
          {toDisplay(s.subtitle)}
        </Text>

        {suttas.map((meta) => (
          <View
            key={meta.slug}
            onLayout={(e) => {
              tops.current[meta.slug] = e.nativeEvent.layout.y;
            }}
            style={styles.section}
          >
            <View style={[styles.sectionHead, { borderColor: palette.divider }]}>
              <Text style={[styles.sectionKicker, { color: palette.link }]}>
                {String(meta.ordinal).padStart(2, "0")} ·{" "}
                {toDisplay(meta.kicker_override ?? meta.pali_name).toUpperCase()}
              </Text>
              <Text style={[styles.sectionTitle, { color: ink, fontFamily: FONTS.serifBold }]}>
                {toDisplay(meta.title)}
              </Text>
              <Text style={[styles.sectionSub, { color: ink, fontFamily: editorialFont }]}>
                {toDisplay(meta.subtitle)}
              </Text>
            </View>

            {meta.slug === "first-talk"
              ? paragraphs(PREFACE[locale]).map((p, i) => (
                  <Text
                    key={i}
                    style={[styles.editorial, { color: ink, fontFamily: editorialFont }]}
                  >
                    {toDisplay(p)}
                  </Text>
                ))
              : null}

            <View style={{ marginTop: 12 }}>
              <MarkdownRenderer>{toDisplay(getSuttaMarkdown(locale, meta.slug))}</MarkdownRenderer>
            </View>

            <View style={styles.drop}>
              <View style={[styles.dropRule, { backgroundColor: palette.accent }]} />
              <Text style={[styles.dropText, { color: ink, fontFamily: editorialFont }]}>
                {toDisplay(DROPS[locale][meta.slug])}
              </Text>
            </View>

            <Link href={`/${meta.slug}`} style={[styles.openLink, { color: palette.link }]}>
              {toDisplay(s.openOnOwnPage)} →
            </Link>
          </View>
        ))}

        <View style={styles.closing}>
          {paragraphs(CLOSING[locale]).map((p, i) => (
            <Text key={i} style={[styles.editorial, { color: ink, fontFamily: editorialFont }]}>
              {toDisplay(p)}
            </Text>
          ))}
        </View>
      </ScrollView>
      <TalkMenu
        sheet={menu}
        id={talk}
        onNotes={() => router.push({ pathname: "/[slug]", params: { slug: talk, notes: "1" } })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  kicker: { textAlign: "center", fontSize: 12, letterSpacing: 2 },
  h1: { textAlign: "center", fontSize: 32, lineHeight: 38, marginTop: 12 },
  lead: { textAlign: "center", fontSize: 17, lineHeight: 25, opacity: 0.75, marginTop: 12 },
  section: { marginTop: 44 },
  sectionHead: { borderTopWidth: 1, paddingTop: 22 },
  sectionKicker: { fontSize: 11, letterSpacing: 1.5 },
  sectionTitle: { fontSize: 26, lineHeight: 32, marginTop: 8 },
  sectionSub: { fontSize: 16, lineHeight: 24, opacity: 0.75, marginTop: 8 },
  editorial: { fontSize: 16, lineHeight: 26, marginTop: 14 },
  drop: { alignItems: "center", marginTop: 20 },
  dropRule: { width: 40, height: 2, borderRadius: 1, marginBottom: 12 },
  dropText: { fontSize: 15, lineHeight: 23, textAlign: "center", paddingHorizontal: 12 },
  openLink: { fontSize: 13, marginTop: 18, textAlign: "right" },
  closing: { marginTop: 52 },
});
