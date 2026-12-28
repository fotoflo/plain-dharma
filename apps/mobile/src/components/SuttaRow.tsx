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

import { SuttaIllustration } from "./SuttaIllustration";
import { TimesRead } from "./TimesRead";
import { Txt } from "./Txt";

/** One sutta in a list: its title, a line about it, and how often it's been read. */
export function SuttaRow({ slug, label }: { slug: TalkSlug; label?: string }) {
  const { locale } = useLocale();
  const { toDisplay } = useZhConvert();
  const s = useStrings().app;
  const talk = isMoreSuttaSlug(slug)
    ? getMoreSutta(slug)
    : getSuttasInOrder(locale).find((t) => t.slug === slug)!;
  const minutes = isSuttaSlug(slug) ? talkMinutes(locale, slug) : null;
  return (
    <LinkRow href={`/${slug}` as Href} style={styles.row}>
      {isSuttaSlug(slug) ? <SuttaIllustration slug={slug} size={64} /> : null}
      <View style={styles.fill}>
        {label ? (
          <Txt size={15} accent>
            {label}
          </Txt>
        ) : null}
        <Txt size={20} leading={1.2}>
          {toDisplay(talk.title)}
        </Txt>
        <Txt size={16} dim={0.75} style={styles.teaser}>
          {toDisplay(talk.teaser)}
        </Txt>
        <TimesRead id={slug} />
      </View>
      {minutes ? (
        <Txt size={16} dim={0.75}>
          {s.minutes.replace("{n}", String(minutes))}
        </Txt>
      ) : null}
    </LinkRow>
  );
}

export function LinkRow({
  href,
  style,
  children,
}: {
  href: Href;
  style: object;
  children: ReactNode;
}) {
  const { palette } = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        style={StyleSheet.flatten([styles.link, style, { borderColor: palette.divider }])}
      >
        {children}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  link: { flexDirection: "row", alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth },
  row: { gap: 14, minHeight: 84, paddingVertical: 12 },
  teaser: { marginTop: 2 },
});
