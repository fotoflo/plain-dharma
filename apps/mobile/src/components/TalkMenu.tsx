import { isSuttaSlug } from "@plain-dharma/content";
import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";

import { AskSheet } from "@/ai-preview/AskSheet";
import { shareLink } from "@/components/player/PlayerSheet";
import { useListen } from "@/components/player/useListen";
import { Sheet, SheetRow, type IconName, type useSheet } from "@/components/Sheet";
import { getTalkHeader, isTalkSlug, talkWebPath } from "@/content/talk";
import { useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { SITE_ORIGIN } from "@/lib/site";
import { useMarginalia } from "@/marginalia/AuthContext";

import { TextSettings } from "./TextSettings";
import { Txt } from "./Txt";

/** The menu's own two sheets. Open "ask" to go straight to asking about the talk. */
export type TalkSheet = "menu" | "ask";

/**
 * The "•••" menu for any talk or sutta, then the text settings, and the sheet for asking
 * about it. It works out its own rows, so it is the same on every page. Only what a sutta
 * really can't do is missing: Listen without audio, My notes where it can't take notes.
 */
export function TalkMenu({
  sheet,
  id,
  title,
  at,
  narrate = true,
  onNotes,
  onPassage,
}: {
  sheet: ReturnType<typeof useSheet<TalkSheet>>;
  /** A talk's slug, or the uid of a sutta we haven't put in our own words. */
  id: string;
  /** For a uid. Undefined until its text is here, and then there are only text settings. */
  title?: string;
  /** The section Listen starts from. The beginning if not given. */
  at?: string;
  /** False for a sutta that is too long to send. */
  narrate?: boolean;
  onNotes?: () => void;
  /** Show these words of the talk on this page. Without it, a quote opens the talk's page. */
  onPassage?: (words: string) => void;
}) {
  const s = useStrings();
  const { locale } = useLocale();
  const { toDisplay } = useZhConvert();
  const { marks } = useMarginalia();
  const listen = useListen();
  const router = useRouter();
  const talk = isTalkSlug(id) ? id : null;
  const name = talk ? getTalkHeader(locale, talk).title : title;
  const notes = marks.filter((m) => m.slug === id).length;

  const rows: { icon: IconName; label: string; value?: string; go: () => void }[] = [];
  if (name) {
    rows.push({
      icon: "chatbubble-ellipses-outline",
      label: s.app.askTalk,
      go: () => sheet.open("ask"),
    });
    if (isSuttaSlug(id)) {
      rows.push({ icon: "volume-medium-outline", label: s.audio.listen, go: () => listen(id, at) });
    }
    if (narrate) {
      rows.push({
        icon: "mic-outline",
        label: s.narrate.entry,
        go: () => router.push({ pathname: "/narrate/[slug]", params: { slug: id } }),
      });
    }
    rows.push({
      icon: "share-outline",
      label: s.app.shareTalk,
      go: () =>
        void shareLink(
          name,
          talk ? `${SITE_ORIGIN}${talkWebPath(talk)}` : `https://suttacentral.net/${id}/en/sujato`,
        ),
    });
    if (onNotes) {
      rows.push({
        icon: "bookmark-outline",
        label: s.app.myNotes,
        value: notes ? String(notes) : undefined,
        go: onNotes,
      });
    }
  }

  return (
    <>
      <Sheet
        visible={sheet.visible && sheet.name === "menu"}
        label={s.app.menu}
        onClose={sheet.close}
        onClosed={sheet.onClosed}
        scroll
      >
        {name ? (
          <Txt size={20} leading={1.2} bold accessibilityRole="header" style={styles.title}>
            {toDisplay(name)}
          </Txt>
        ) : null}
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
      <AskSheet
        visible={sheet.visible && sheet.name === "ask"}
        id={id}
        onClose={sheet.close}
        onPassage={onPassage}
      />
    </>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4, marginBottom: 6 },
});
