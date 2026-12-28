import { isSuttaSlug, getMeta, type Locale, type SuttaSlug } from "@plain-dharma/content";
import {
  addRecording,
  allParagraphs,
  buildNarrationScript,
  chooseTake,
  chosenTake,
  emptyProject,
  NARRATABLE,
  progress,
  readingOrder,
  type NarrationProject,
} from "@plain-dharma/content/narration";
import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync } from "expo-audio";
import { Redirect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Linking, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DecorativeBackground } from "@/components/DecorativeBackground";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Sheet, SheetRow, SolidButton, useSheet } from "@/components/Sheet";
import { SubScreen } from "@/components/SubScreen";
import { Txt } from "@/components/Txt";
import { getSuttaMarkdown } from "@/content/markdown";
import { useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { logEvent } from "@/lib/analytics";
import { ReadingView } from "@/narration/ReadingView";
import { SendForm } from "@/narration/SendForm";
import { SoundCheck } from "@/narration/SoundCheck";
import {
  adoptRecording,
  deleteProject,
  discardRecording,
  loadProject,
  recordingFile,
  saveProject,
} from "@/narration/store";
import { TakeList } from "@/narration/TakeList";
import { Body } from "@/narration/ui";
import { useTheme } from "@/theme/ThemeContext";
import {
  useNarrationRecorder,
  type FinishedFile,
  type Line,
} from "@/narration/useNarrationRecorder";
import { useTakePlayer } from "@/narration/useTakePlayer";

export default function NarrateScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { locale } = useLocale();
  if (!slug || !isSuttaSlug(slug) || !NARRATABLE.includes(slug)) return <Redirect href="/" />;
  // Keyed, so switching language starts from that language's own recordings.
  return <Narrate key={`${locale}/${slug}`} locale={locale} slug={slug} />;
}

type Mode = "overview" | "check" | "send";

function Narrate({ locale, slug }: { locale: Locale; slug: SuttaSlug }) {
  const strings = useStrings();
  const s = strings.narrate;
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const menu = useSheet<"menu">();
  const { toDisplay } = useZhConvert();
  const script = useMemo(
    () => buildNarrationScript(locale, slug, getSuttaMarkdown(locale, slug)),
    [locale, slug],
  );
  const everyLine = useMemo<Line[]>(
    () => script.flatMap((x) => x.paragraphs.map((paragraph) => ({ sectionId: x.id, paragraph }))),
    [script],
  );

  const [project, setProject] = useState<NarrationProject | null>(null);
  const [mode, setMode] = useState<Mode>("overview");
  const [lines, setLines] = useState<Line[]>([]);
  const [notice, setNotice] = useState("");

  // The recorder closes files outside React's render cycle, so the newest
  // project is held in a ref and written to disk before anything else.
  const latest = useRef<NarrationProject>(emptyProject(locale, slug));
  const change = useCallback(
    (update: (p: NarrationProject) => NarrationProject) => {
      const before = latest.current;
      const after = update(before);
      if (after === before) return;
      latest.current = after;
      setProject(after);
      try {
        saveProject(after);
      } catch {
        setNotice(s.storageError);
      }
    },
    [s.storageError],
  );

  useEffect(() => {
    let alive = true;
    void loadProject(locale, slug)
      .catch(() => emptyProject(locale, slug))
      .then((p) => {
        if (!alive) return;
        latest.current = p;
        setProject(p);
      });
    void logEvent("narration_opened", { slug, locale });
    return () => {
      alive = false;
    };
  }, [locale, slug]);

  const onFile = (f: FinishedFile) => {
    try {
      const kept = adoptRecording(locale, slug, f.uri);
      if (!kept) return setNotice(s.storageError);
      change((p) => addRecording(p, { ...kept, durationMs: Math.round(f.durationMs) }, f.marks));
    } catch {
      discardRecording(f.uri);
      setNotice(s.storageError);
    }
  };
  const onDone = (interrupted: boolean) => {
    if (interrupted) setNotice(s.interrupted);
    const state = progress(latest.current, script);
    void logEvent("narration_recorded", { slug, locale, done: state.done, total: state.total });
  };

  const rec = useNarrationRecorder({ onFile, onDone });
  const uriOf = useCallback((name: string) => recordingFile({ locale, slug }, name).uri, [locale, slug]);
  const player = useTakePlayer(uriOf);

  const micAllowed = async () => {
    const now = await getRecordingPermissionsAsync();
    const { granted } = now.granted ? now : await requestRecordingPermissionsAsync();
    if (!granted) {
      Alert.alert(s.entry, s.micDenied, [
        { text: s.cancel, style: "cancel" },
        { text: s.openSettings, onPress: () => void Linking.openSettings() },
      ]);
    }
    return granted;
  };

  const record = async (todo: Line[], from = 0) => {
    player.stop();
    setNotice("");
    if (!(await micAllowed())) return;
    setLines(todo);
    try {
      await rec.start(todo, from);
    } catch {
      setNotice(s.startError);
    }
  };

  const title = toDisplay(getMeta(locale, slug).title);
  const back = `← ${title}`;
  if (!project) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg }}>
        <ScreenHeader back={title} />
      </View>
    );
  }

  const { done, total, next } = progress(project, script);
  const finished = next === -1;

  if (mode === "send") {
    return (
      <SubScreen back={back} kicker={title} title={s.sendTitle}>
        <SendForm project={project} script={script} onChange={change} onClose={() => setMode("overview")} />
      </SubScreen>
    );
  }
  if (mode === "check") {
    const opening = script.find((x) => x.id === "opening") ?? script[0];
    return (
      <SubScreen back={back} kicker={title} title={s.soundCheck}>
        <SoundCheck
          line={toDisplay(opening.paragraphs[0].text)}
          onClose={() => setMode("overview")}
          onError={() => {
            setNotice(s.startError);
            setMode("overview");
          }}
        />
      </SubScreen>
    );
  }

  const readyTakes = allParagraphs(script).flatMap((p) => chosenTake(project, p) ?? []);

  const confirmDelete = () =>
    Alert.alert(s.deleteAll, s.deleteConfirm, [
      { text: s.cancel, style: "cancel" },
      {
        text: s.delete,
        style: "destructive",
        onPress: () => {
          player.stop();
          deleteProject(locale, slug);
          latest.current = emptyProject(locale, slug);
          setProject(latest.current);
        },
      },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <DecorativeBackground />
      <ScreenHeader back={title} backTo={`/${slug}`} onMenu={() => menu.open("menu")} />
      <ScrollView contentContainerStyle={styles.page}>
        <Txt size={32} leading={1.15} bold accessibilityRole="header">
          {s.entry}
        </Txt>
        {done === 0 ? (
          <View style={styles.intro}>
            <Body>{s.intro}</Body>
            <Body dim>{s.tip}</Body>
          </View>
        ) : (
          <Txt size={17} dim={0.8} style={styles.hint}>
            {s.rowHint}
          </Txt>
        )}
        <TakeList
          project={project}
          script={script}
          playing={player.playing}
          onPlay={(t) => void player.play([t])}
          onStop={player.stop}
          onChoose={(t) => change((p) => chooseTake(p, t))}
          onRecord={(sectionId, paragraph) => void record([{ sectionId, paragraph }])}
        />
      </ScrollView>

      <View
        style={[
          styles.footer,
          { borderColor: palette.divider, paddingBottom: Math.max(insets.bottom, 16) },
        ]}
      >
        {notice || player.error ? (
          <Txt size={16} leading={1.35} accessibilityLiveRegion="polite" style={styles.status}>
            {notice || s.playError}
          </Txt>
        ) : done > 0 ? (
          <Txt size={15} dim={0.75} style={styles.status}>
            {s.progress.replace("{done}", String(done)).replace("{total}", String(total))}
          </Txt>
        ) : null}
        {player.playing ? (
          <SolidButton bold icon="stop" label={s.stopPlaying} onPress={player.stop} />
        ) : finished ? (
          <SolidButton
            bold
            label={project.sentAt ? s.sent : s.send}
            onPress={() => setMode("send")}
          />
        ) : (
          <SolidButton
            bold
            label={done === 0 ? s.start : s.resume}
            onPress={() => {
              const order = readingOrder(project, everyLine);
              void record(order.lines, order.from);
            }}
          />
        )}
      </View>

      <Sheet
        visible={menu.visible}
        label={strings.app.menu}
        onClose={menu.close}
        onClosed={menu.onClosed}
      >
        {done > 0 ? (
          <SheetRow
            icon="play-outline"
            label={s.playAll}
            onPress={() => menu.closeThen(() => void player.play(readyTakes))}
          />
        ) : null}
        <SheetRow
          icon="pulse-outline"
          label={s.soundCheck}
          last={project.takes.length === 0}
          onPress={() =>
            menu.closeThen(() => {
              player.stop();
              void micAllowed().then((ok) => ok && setMode("check"));
            })
          }
        />
        {project.takes.length > 0 ? (
          <SheetRow
            icon="trash-outline"
            label={s.deleteAll}
            last
            onPress={() => menu.closeThen(confirmDelete)}
          />
        ) : null}
      </Sheet>

      {/* Laid over the list, not swapped for it, so a retake comes back to the
          same paragraph, still open. */}
      {rec.phase !== "idle" ? (
        <View style={styles.cover} accessibilityViewIsModal>
          <ReadingView
            lines={lines}
            index={rec.index}
            phase={rec.phase}
            count={rec.count}
            level={rec.level}
            onNext={() => void rec.next()}
            onBack={() => void rec.back()}
            onAgain={rec.again}
            onStop={() => void rec.stop()}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingTop: 22, paddingHorizontal: 24, paddingBottom: 24 },
  intro: { gap: 12, marginTop: 10, marginBottom: 8 },
  hint: { marginTop: 4, marginBottom: 6 },
  footer: { paddingTop: 12, paddingHorizontal: 24, borderTopWidth: StyleSheet.hairlineWidth },
  status: { textAlign: "center", marginBottom: 10 },
  cover: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
});
