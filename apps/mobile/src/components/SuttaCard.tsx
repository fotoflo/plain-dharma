import { getSuttasInOrder, isSuttaSlug } from "@plain-dharma/content";
import { getMoreSutta, isMoreSuttaSlug } from "@plain-dharma/content/more";
import { Link, type Href } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { talkMinutes } from "@/audio/manifest";
import type { TalkSlug } from "@/content/talk";
import { useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { useTheme } from "@/theme/ThemeContext";
import { useBigText } from "@/theme/useBigText";

import { SuttaIllustration } from "./SuttaIllustration";
import { TimesRead } from "./TimesRead";
import { Txt } from "./Txt";

/** A card for one sutta: its title, a line about it, and how often it's been read. */
export function SuttaCard({ slug, label }: { slug: TalkSlug; label?: string }) {
  const { locale } = useLocale();
  const { toDisplay } = useZhConvert();
  const s = useStrings().app;
  const bigText = useBigText();
  const talk = isMoreSuttaSlug(slug)
    ? getMoreSutta(slug)
    : getSuttasInOrder(locale).find((t) => t.slug === slug)!;
  const minutes = isSuttaSlug(slug) ? talkMinutes(locale, slug) : null;
  return (
    <LinkCard href={`/${slug}` as Href} style={bigText ? styles.stacked : null}>
      {isSuttaSlug(slug) ? <SuttaIllustration slug={slug} size={64} /> : null}
      <View style={bigText ? null : styles.fill}>
        {label ? (
          <Txt size={15} accent>
            {label}
          </Txt>
        ) : null}
        <Txt size={20} leading={1.2} bold>
          {toDisplay(talk.title)}
        </Txt>
        <Txt size={16} dim={0.75} style={styles.teaser}>
          {toDisplay(talk.teaser)}
        </Txt>
        <View style={styles.facts}>
          {minutes ? (
            <Txt size={15} dim={0.75} style={styles.minutes}>
              {s.minutes.replace("{n}", String(minutes))}
            </Txt>
          ) : null}
          <TimesRead id={slug} />
        </View>
      </View>
    </LinkCard>
  );
}

/** A card that opens a page. */
export function LinkCard({
  href,
  style,
  children,
}: {
  href: Href;
  style?: object | null;
  children: ReactNode;
}) {
  const { palette } = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        style={StyleSheet.flatten([
          styles.card,
          { backgroundColor: palette.sheet, borderColor: palette.sheetLine },
          style,
        ])}
      >
        {children}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    marginTop: 12,
  },
  stacked: { flexDirection: "column", alignItems: "stretch" },
  facts: { flexDirection: "row", flexWrap: "wrap", columnGap: 14 },
  minutes: { marginTop: 4 },
  teaser: { marginTop: 2 },
});
