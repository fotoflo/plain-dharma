import { isSuttaSlug } from "@plain-dharma/content";
import { NARRATABLE } from "@plain-dharma/content/narration";
import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";

import { AI_PREVIEW } from "@/ai-preview/flag";
import { hasSampleAnswers } from "@/ai-preview/sampleAnswers";
import { shareLink } from "@/components/player/PlayerSheet";
import { useListen } from "@/components/player/useListen";
import { Sheet, SheetRow, type IconName, type useSheet } from "@/components/Sheet";
import { getTalkHeader, talkWebPath, type TalkSlug } from "@/content/talk";
import { useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { SITE_ORIGIN } from "@/lib/site";
import { useMarginalia } from "@/marginalia/AuthContext";

import { TextSettings } from "./TextSettings";
import { Txt } from "./Txt";

/**
 * The "•••" menu for one talk, then the text settings. It works out its own rows
 * from the talk, so it is the same on the talk's page and on the Read tab.
 */
export function TalkMenu({
  sheet,
  slug,
  at,
  onNotes,
  onAsk,
}: {
  sheet: ReturnType<typeof useSheet<"menu">>;
  slug: TalkSlug;
  /** The section Listen starts from. The beginning if not given. */
  at?: string;
  onNotes: () => void;
  /** AI preview only. */
  onAsk?: () => void;
}) {
  const s = useStrings();
  const { locale } = useLocale();
  const { toDisplay } = useZhConvert();
  const { marks } = useMarginalia();
  const listen = useListen();
  const router = useRouter();
  const { title } = getTalkHeader(locale, slug);
  const notes = marks.filter((m) => m.slug === slug).length;

  const rows: { icon: IconName; label: string; value?: string; go: () => void }[] = [];
  if (isSuttaSlug(slug)) {
    rows.push({
      icon: "volume-medium-outline",
      label: s.audio.listen,
      go: () => listen(slug, at),
    });
  }
  if (AI_PREVIEW && onAsk && locale === "en" && hasSampleAnswers(slug)) {
    rows.push({ icon: "chatbubble-ellipses-outline", label: "Ask about this talk", go: onAsk });
  }
  rows.push(
    {
      icon: "share-outline",
      label: s.app.shareTalk,
      go: () => void shareLink(title, `${SITE_ORIGIN}${talkWebPath(slug)}`),
    },
    {
      icon: "bookmark-outline",
      label: s.app.myNotes,
      value: notes ? String(notes) : undefined,
      go: onNotes,
    },
  );
  if (isSuttaSlug(slug) && NARRATABLE.includes(slug)) {
    rows.push({
      icon: "mic-outline",
      label: s.narrate.entry,
      go: () => router.push({ pathname: "/narrate/[slug]", params: { slug } }),
    });
  }

  return (
    <Sheet
      visible={sheet.visible}
      label={s.app.menu}
      onClose={sheet.close}
      onClosed={sheet.onClosed}
      scroll
    >
      <Txt size={20} leading={1.2} bold accessibilityRole="header" style={styles.title}>
        {toDisplay(title)}
      </Txt>
      {rows.map(({ go, ...row }, i) => (
        // The text settings draw the line under the last row.
        <SheetRow
          key={row.label}
          {...row}
          onPress={() => sheet.closeThen(go)}
          last={i === rows.length - 1}
        />
      ))}
      <TextSettings />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4, marginBottom: 6 },
});
