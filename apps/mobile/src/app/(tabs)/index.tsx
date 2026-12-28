import { Ionicons } from "@expo/vector-icons";
import { SUTTAS } from "@plain-dharma/content";
import { assetUrl } from "@plain-dharma/content/assets";
import {
  MORE_SUTTA_GROUPS,
  PATH_STEPS,
  type MoreSuttaSlug,
} from "@plain-dharma/content/more";
import { Image } from "expo-image";
import { Link, type Href } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAudio } from "@/audio/AudioProvider";
import { DecorativeBackground } from "@/components/DecorativeBackground";
import { usePlayer } from "@/components/player/PlayerSheet";
import { SolidButton } from "@/components/Sheet";
import { LinkCard, SuttaCard } from "@/components/SuttaCard";
import { TopicChips } from "@/components/TopicChips";
import { Txt } from "@/components/Txt";
import { sectionTitle } from "@/content/markdown";
import { readingCard, readingFor } from "@/content/readings";
import { getTalkHeader } from "@/content/talk";
import { CATEGORIES } from "@/content/topics";
import { useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { usePlace, type Place } from "@/lib/place";
import { useToday } from "@/lib/useToday";
import { useTabBarInset, useTabBarScroll } from "@/navigation/TabBar";
import { useTheme } from "@/theme/ThemeContext";
import { useBigText } from "@/theme/useBigText";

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

        <TodaysReading />

        {SUTTAS.map((slug) => (
          <SuttaCard key={slug} slug={slug} />
        ))}

        <Txt size={26} bold accessibilityRole="header" style={styles.h2}>
          {s.moreSuttas}
        </Txt>
        <Txt size={17} leading={1.35} dim={0.8} style={styles.h2Note}>
          {s.moreSuttasNote}
        </Txt>
        {MORE.map(({ slug, label }) => (
          <SuttaCard key={slug} slug={slug} label={label} />
        ))}

        <Txt size={26} bold accessibilityRole="header" style={styles.h2}>
          {s.topics}
        </Txt>
        <View style={styles.topics}>
          <TopicChips topics={CATEGORIES} />
        </View>

        <View style={styles.foot}>
          <LinkCard href="/download">
            <Image
              source={assetUrl("downloads/plain-dharma-cover.jpg")}
              style={styles.cover}
              contentFit="cover"
              transition={200}
              alt=""
            />
            <FootText title={s.theBook} note={s.theBookNote} />
          </LinkCard>
          <LinkCard href="/newsletter">
            <View style={[styles.cover, styles.footIcon]}>
              <Ionicons name="mail-outline" size={26} color={palette.link} />
            </View>
            <FootText title={strings.more.newsletter} note={s.newsletterNote} />
          </LinkCard>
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
  const bigText = useBigText();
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
        {bigText ? null : <Ionicons name="chevron-forward" size={22} color={palette.link} />}
      </Pressable>
    </Link>
  );
}

/** Today's talk. Opened from here, it has the daily reminder at its end. */
function TodaysReading() {
  const { locale } = useLocale();
  const { toDisplay } = useZhConvert();
  const s = useStrings().app;
  const slug = readingFor(locale, useToday());
  const { title, teaser } = readingCard(locale, slug);
  return (
    <LinkCard href={{ pathname: "/[slug]", params: { slug, daily: "1" } }}>
      <View style={styles.fill}>
        <Txt size={16} accent>
          {s.todaysReading}
        </Txt>
        <Txt size={20} leading={1.2} bold style={styles.teaser}>
          {toDisplay(title)}
        </Txt>
        <Txt size={16} dim={0.75} style={styles.teaser}>
          {toDisplay(teaser)}
        </Txt>
      </View>
    </LinkCard>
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
  },
  teaser: { marginTop: 2 },
  h2: { marginTop: 36 },
  h2Note: { marginTop: 4, marginBottom: 6 },
  topics: { marginTop: 14 },
  foot: { marginTop: 20 },
  cover: { width: 42, height: 63, borderRadius: 3 },
  footIcon: { alignItems: "center", justifyContent: "center" },
});
