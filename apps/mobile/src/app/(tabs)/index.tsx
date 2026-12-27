import { Ionicons } from "@expo/vector-icons";
import { getSuttasInOrder, SUTTAS } from "@plain-dharma/content";
import { assetUrl } from "@plain-dharma/content/assets";
import {
  getMoreSutta,
  MORE_SUTTA_GROUPS,
  PATH_STEPS,
  type MoreSuttaSlug,
} from "@plain-dharma/content/more";
import { Image } from "expo-image";
import { Link, type Href } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAudio } from "@/audio/AudioProvider";
import { talkMinutes } from "@/audio/manifest";
import { DecorativeBackground } from "@/components/DecorativeBackground";
import { usePlayer } from "@/components/player/PlayerSheet";
import { SolidButton } from "@/components/Sheet";
import { SuttaIllustration } from "@/components/SuttaIllustration";
import { Txt } from "@/components/Txt";
import { sectionTitle } from "@/content/markdown";
import { getTalkHeader } from "@/content/talk";
import { useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { usePlace, type Place } from "@/lib/place";
import { useTabBarInset, useTabBarScroll } from "@/navigation/TabBar";
import { useTheme } from "@/theme/ThemeContext";

/** Our other suttas, in path order, each under the name of its step or group. */
const MORE: { slug: MoreSuttaSlug; label: string }[] = [
  ...PATH_STEPS.flatMap((step) => step.suttas.map((slug) => ({ slug, label: step.name }))),
  ...MORE_SUTTA_GROUPS.flatMap((g) => g.suttas.map((slug) => ({ slug, label: g.title }))),
];

export default function HomeScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const onScroll = useTabBarScroll();
  const tabBarInset = useTabBarInset();
  const { playFrom } = useAudio();
  const { openPlayer } = usePlayer();
  const { locale } = useLocale();
  const { toDisplay } = useZhConvert();
  const strings = useStrings();
  const s = strings.app;
  const place = usePlace();

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <DecorativeBackground />
      <ScrollView
        style={{ backgroundColor: "transparent" }}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingTop: insets.top + 20,
          paddingBottom: tabBarInset + 24,
          paddingHorizontal: 24,
        }}
      >
        {place ? (
          <CarryOn place={place} />
        ) : (
          <View style={styles.hero}>
            <Txt size={36} leading={1.12} bold accessibilityRole="header">
              {strings.home.heroLine1}
              {"\n"}
              {strings.home.heroLine2}
            </Txt>
            <Txt leading={1.4} dim={0.85} style={styles.heroSub}>
              {strings.home.heroSubtitle}
            </Txt>
            <SolidButton
              icon="play"
              label={s.listenToAll}
              onPress={() => {
                void playFrom(locale, SUTTAS[0]);
                openPlayer();
              }}
            />
          </View>
        )}

        {getSuttasInOrder(locale).map((talk) => {
          const minutes = talkMinutes(locale, talk.slug);
          return (
            <Row key={talk.slug} href={`/${talk.slug}`} style={styles.talk}>
              <SuttaIllustration slug={talk.slug} size={64} />
              <View style={styles.fill}>
                <Txt size={20} leading={1.2}>
                  {toDisplay(talk.title)}
                </Txt>
                <Txt size={16} dim={0.75} style={styles.teaser}>
                  {toDisplay(talk.teaser)}
                </Txt>
              </View>
              {minutes ? (
                <Txt size={16} dim={0.75}>
                  {s.minutes.replace("{n}", String(minutes))}
                </Txt>
              ) : null}
            </Row>
          );
        })}

        <Txt size={26} bold accessibilityRole="header" style={styles.h2}>
          {s.moreSuttas}
        </Txt>
        <Txt size={17} leading={1.35} dim={0.8} style={styles.h2Note}>
          {s.moreSuttasNote}
        </Txt>
        {MORE.map(({ slug, label }) => {
          const m = getMoreSutta(slug);
          return (
            <Row key={slug} href={`/${slug}` as Href} style={styles.more}>
              <View style={styles.fill}>
                <Txt size={15} accent>
                  {label}
                </Txt>
                <Txt size={20} leading={1.2}>
                  {m.title}
                </Txt>
                <Txt size={16} dim={0.75} style={styles.teaser}>
                  {m.teaser}
                </Txt>
              </View>
            </Row>
          );
        })}

        <View style={styles.foot}>
          <Row href="/download" style={styles.footRow}>
            <Image
              source={assetUrl("downloads/plain-dharma-cover.jpg")}
              style={styles.cover}
              contentFit="cover"
              transition={200}
              alt=""
            />
            <FootText title={s.theBook} note={s.theBookNote} />
          </Row>
          <Row href="/newsletter" style={styles.footRow}>
            <View style={[styles.cover, styles.footIcon]}>
              <Ionicons name="mail-outline" size={26} color={palette.link} />
            </View>
            <FootText title={strings.more.newsletter} note={s.newsletterNote} />
          </Row>
        </View>
      </ScrollView>
    </View>
  );
}

/** Back to where the reader stopped, reading or listening. */
function CarryOn({ place }: { place: Place }) {
  const { palette } = useTheme();
  const { locale } = useLocale();
  const { toDisplay } = useZhConvert();
  const s = useStrings();
  return (
    <Link href={`/${place.slug}?at=${encodeURIComponent(place.sectionId)}` as Href} asChild>
      <Pressable
        accessibilityRole="button"
        style={StyleSheet.flatten([styles.carryOn, { backgroundColor: palette.sheet }])}
      >
        <View style={styles.fill}>
          <Txt size={16} accent>
            {s.app.carryOn}
          </Txt>
          <Txt size={22} leading={1.2} bold>
            {toDisplay(getTalkHeader(locale, place.slug).title)}
          </Txt>
          <Txt size={17} dim={0.8} style={styles.teaser}>
            {toDisplay(sectionTitle(locale, place.slug, place.sectionId) ?? s.audio.trackOpening)}
          </Txt>
        </View>
        <Ionicons name="chevron-forward" size={22} color={palette.link} />
      </Pressable>
    </Link>
  );
}

function Row({ href, style, children }: { href: Href; style: object; children: ReactNode }) {
  const { palette } = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        style={StyleSheet.flatten([styles.row, style, { borderColor: palette.divider }])}
      >
        {children}
      </Pressable>
    </Link>
  );
}

function FootText({ title, note }: { title: string; note: string }) {
  const { palette } = useTheme();
  return (
    <>
      <View style={styles.fill}>
        <Txt size={20}>{title}</Txt>
        <Txt size={16} dim={0.75}>
          {note}
        </Txt>
      </View>
      <Ionicons name="chevron-forward" size={20} color={palette.link} />
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hero: { marginBottom: 16 },
  heroSub: { marginTop: 8, marginBottom: 18 },
  carryOn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 18,
    marginBottom: 8,
  },
  row: { flexDirection: "row", alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth },
  talk: { gap: 14, minHeight: 92, paddingVertical: 12 },
  teaser: { marginTop: 2 },
  h2: { marginTop: 36 },
  h2Note: { marginTop: 4, marginBottom: 6 },
  more: { minHeight: 84, paddingVertical: 12 },
  foot: { marginTop: 28 },
  footRow: { gap: 16, minHeight: 84, paddingVertical: 10 },
  cover: { width: 42, height: 63, borderRadius: 3 },
  footIcon: { alignItems: "center", justifyContent: "center" },
});
