/**
 * The player, its contents list and the end screen: one bottom sheet for the
 * whole app, so it opens the same from Home, the Read tab and any talk.
 */

import { Ionicons } from "@expo/vector-icons";
import { getMeta, SUTTAS, type SuttaSlug } from "@plain-dharma/content";
import {
  createContext,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  View,
  type GestureResponderEvent,
} from "react-native";
import { Event, useProgress, useTrackPlayerEvents } from "react-native-track-player";

import { useAudio } from "@/audio/AudioProvider";
import { useDownloads } from "@/audio/DownloadsProvider";
import { formatTime, sectionDuration, talkMinutes } from "@/audio/manifest";
import { ProgressLine, Sheet, SolidButton, useSheet } from "@/components/Sheet";
import { Txt } from "@/components/Txt";
import { useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { SITE_ORIGIN } from "@/lib/site";
import { useTheme } from "@/theme/ThemeContext";

type SheetName = "player" | "contents" | "end";

const PlayerContext = createContext<{ openPlayer: (view?: "player" | "contents") => void } | null>(
  null,
);

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
  return ctx;
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { sections, loop, loadAll } = useAudio();
  const { locale } = useLocale();
  const strings = useStrings().app;
  const sheet = useSheet<SheetName>();
  const { open } = sheet;
  const empty = sections.length === 0;

  useTrackPlayerEvents([Event.PlaybackQueueEnded], () => {
    if (!loop) open("end");
  });

  const value = useMemo(
    () => ({
      openPlayer: (view: "player" | "contents" = "player") => {
        if (view === "contents" && empty) void loadAll(locale);
        open(view);
      },
    }),
    [open, empty, loadAll, locale],
  );

  const label =
    sheet.name === "end"
      ? strings.allSixDone
      : sheet.name === "contents"
        ? strings.contents
        : strings.player;

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <Sheet visible={sheet.visible} label={label} onClose={sheet.close} onClosed={sheet.onClosed}>
        {sheet.name === "end" ? (
          <End onAgain={() => open("player")} closeThen={sheet.closeThen} />
        ) : sheet.name === "contents" ? (
          <Contents onBack={() => open("player")} />
        ) : sheet.name === "player" ? (
          <Player onContents={() => open("contents")} onEnd={() => open("end")} />
        ) : null}
      </Sheet>
    </PlayerContext.Provider>
  );
}

/** The two lines that name what's playing: the section, then its talk. */
export function useTrackNames(): { track: string; talk: string } | null {
  const { current, sections, index } = useAudio();
  const { toDisplay } = useZhConvert();
  const s = useStrings().app;
  if (!current) return null;
  const title = toDisplay(getMeta(current.locale, current.slug).title);
  return current.sectionId === "title"
    ? { track: title, talk: s.talkOfSix.replace("{n}", String(SUTTAS.indexOf(current.slug) + 1)) }
    : { track: toDisplay(sections[index].title), talk: title };
}

function Player({ onContents, onEnd }: { onContents: () => void; onEnd: () => void }) {
  const { palette } = useTheme();
  const { toDisplay } = useZhConvert();
  const strings = useStrings();
  const s = strings.app;
  const a = useAudio();
  const names = useTrackNames();

  if (a.error) {
    return (
      <Txt style={styles.message} size={18}>
        {a.error}
      </Txt>
    );
  }
  if (!a.current || !names) {
    return <ActivityIndicator color={palette.accent} style={styles.message} />;
  }

  const { locale, slug } = a.current;
  const nextSlug: SuttaSlug | undefined = SUTTAS[SUTTAS.indexOf(slug) + 1];
  const nextTitle = nextSlug ? toDisplay(getMeta(locale, nextSlug).title) : s.goToEnd;

  return (
    <View>
      <Pressable
        onPress={onContents}
        accessibilityRole="button"
        accessibilityLabel={`${names.track}. ${s.contents}`}
        style={styles.track}
      >
        <Txt size={23} style={styles.trackName}>
          {names.track}
        </Txt>
        <Ionicons name="chevron-down" size={20} color={palette.link} />
      </Pressable>
      <Txt size={16} dim={0.75} style={styles.centered}>
        {names.talk}
      </Txt>

      <Scrubber />

      <View style={styles.transport}>
        <Pressable
          onPress={() => a.seekBy(-5)}
          accessibilityRole="button"
          accessibilityLabel={strings.audio.back5}
          style={styles.jump}
        >
          <Txt size={19}>−5</Txt>
        </Pressable>
        <Pressable
          onPress={a.togglePlay}
          accessibilityRole="button"
          accessibilityLabel={a.isPlaying ? strings.audio.pause : strings.audio.play}
          style={[styles.play, { backgroundColor: palette.accentStrong }]}
        >
          <Ionicons
            name={a.isPlaying ? "pause" : "play"}
            size={32}
            color={palette.onAccent}
            style={a.isPlaying ? undefined : styles.playGlyph}
          />
        </Pressable>
        <Pressable
          onPress={() => a.seekBy(5)}
          accessibilityRole="button"
          accessibilityLabel={strings.audio.forward5}
          style={styles.jump}
        >
          <Txt size={19}>+5</Txt>
        </Pressable>
      </View>

      <View style={styles.settings}>
        <Pressable
          onPress={a.toggleLoop}
          accessibilityRole="switch"
          accessibilityLabel={a.loop ? s.loopOn : s.loopOff}
          accessibilityState={{ checked: a.loop }}
          style={styles.setting}
        >
          <Ionicons name="repeat" size={20} color={a.loop ? palette.link : palette.ink} />
          <Txt size={17} accent={a.loop}>
            {a.loop ? s.loopOn : s.loopOff}
          </Txt>
        </Pressable>
        {a.hasFast ? (
          <Pressable
            onPress={() => a.setSpeed(a.speed === "slow" ? "fast" : "slow")}
            accessibilityRole="button"
            style={styles.setting}
          >
            <Txt size={17} accent>
              {a.speed === "slow" ? s.slowerPace : s.fasterPace}
            </Txt>
          </Pressable>
        ) : null}
      </View>

      <Pressable
        onPress={() => {
          if (nextSlug) return void a.playFrom(locale, nextSlug);
          a.finish();
          onEnd();
        }}
        accessibilityRole="button"
        style={[styles.next, { borderColor: palette.sheetLine }]}
      >
        <View style={styles.fill}>
          {nextSlug ? (
            <Txt size={15} dim={0.75}>
              {s.nextTalk}
            </Txt>
          ) : null}
          <Txt size={19}>{nextTitle}</Txt>
        </View>
        <Ionicons name="chevron-forward" size={20} color={palette.link} />
      </Pressable>
    </View>
  );
}

/** On its own, so the four ticks a second redraw this and not the whole sheet. */
function Scrubber() {
  const { sections, index, speed, seekTo } = useAudio();
  const { position, duration } = useProgress(250);
  const s = useStrings().audio;
  const width = useRef(0);
  const total = duration > 0 ? duration : sectionDuration(sections[index], speed);
  const onPress = (e: GestureResponderEvent) => {
    if (width.current > 0) seekTo((e.nativeEvent.locationX / width.current) * total);
  };
  return (
    <>
      <Pressable
        onLayout={(e) => {
          width.current = e.nativeEvent.layout.width;
        }}
        onPress={onPress}
        accessibilityRole="adjustable"
        accessibilityLabel={s.seek}
        accessibilityValue={{ text: `${formatTime(position)} / ${formatTime(total)}` }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) =>
          seekTo(
            Math.max(0, Math.min(total, position + (e.nativeEvent.actionName === "increment" ? 15 : -15))),
          )
        }
        style={styles.scrub}
      >
        <View pointerEvents="none">
          <ProgressLine value={position / total} />
        </View>
      </Pressable>
      <View style={styles.times}>
        <Txt size={15} dim={0.75} style={styles.tabular}>
          {formatTime(position)}
        </Txt>
        <Txt size={15} dim={0.75} style={styles.tabular}>
          {formatTime(total)}
        </Txt>
      </View>
    </>
  );
}

function Contents({ onBack }: { onBack: () => void }) {
  const { palette } = useTheme();
  const { locale: appLocale } = useLocale();
  const { toDisplay } = useZhConvert();
  const s = useStrings().app;
  const { sections, current, index, speed, playFrom } = useAudio();
  const locale = current?.locale ?? appLocale;
  const scroll = useRef<ScrollView>(null);

  return (
    <View>
      {current ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={s.player}
          style={styles.back}
        >
          <Ionicons name="arrow-back" size={20} color={palette.link} />
          <Txt accent>{s.player}</Txt>
        </Pressable>
      ) : null}
      <ScrollView ref={scroll} style={styles.list}>
        {SUTTAS.map((slug) => {
          const on = current?.slug === slug;
          const minutes = talkMinutes(locale, slug);
          return (
            <View
              key={slug}
              onLayout={(e) => {
                // Bring the open talk to the top, whichever of the six it is.
                if (on) scroll.current?.scrollTo({ y: e.nativeEvent.layout.y, animated: true });
              }}
            >
              <Pressable
                onPress={() => void playFrom(locale, slug)}
                accessibilityRole="button"
                accessibilityState={{ expanded: on }}
                style={[styles.talk, { borderColor: palette.sheetLine }]}
              >
                <Txt size={19} bold accent={on} style={styles.fill}>
                  {toDisplay(getMeta(locale, slug).title)}
                </Txt>
                {minutes ? (
                  <Txt size={16} accent={on} dim={0.8}>
                    {s.minutes.replace("{n}", String(minutes))}
                  </Txt>
                ) : null}
              </Pressable>
              {on
                ? sections.map((sec, i) => {
                    const [talk, id] = sec.id.split("--");
                    if (talk !== slug || id === "title") return null;
                    return (
                      <Pressable
                        key={sec.id}
                        onPress={() => void playFrom(locale, slug, id)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: i === index }}
                        style={[styles.section, { borderColor: palette.sheetLine }]}
                      >
                        <Txt accent={i === index} style={styles.fill}>
                          {toDisplay(sec.title)}
                        </Txt>
                        <Txt size={16} accent={i === index} dim={0.8} style={styles.tabular}>
                          {formatTime(sectionDuration(sec, speed))}
                        </Txt>
                      </Pressable>
                    );
                  })
                : null}
            </View>
          );
        })}
      </ScrollView>
      <Offline />
    </View>
  );
}

/** Saves all six talks to the phone. Starts at once: nothing is asked for first. */
function Offline() {
  const { palette } = useTheme();
  const { locale } = useLocale();
  const s = useStrings();
  const { downloaded, busyLocale, progress, error, download } = useDownloads();

  if (downloaded[locale]) {
    return (
      <View style={styles.offline} accessibilityLiveRegion="polite">
        <Ionicons name="checkmark" size={22} color={palette.link} />
        <Txt size={19}>{s.app.savedOffline}</Txt>
      </View>
    );
  }
  if (busyLocale === locale) {
    const { done, total } = progress ?? { done: 0, total: 0 };
    return (
      <View style={styles.downloading} accessibilityLiveRegion="polite">
        <View style={styles.downloadLine}>
          <Txt>{s.app.downloadingNarration}</Txt>
          {total > 0 ? (
            <Txt dim={0.8}>
              {s.app.countOf.replace("{done}", String(done)).replace("{total}", String(total))}
            </Txt>
          ) : null}
        </View>
        <ProgressLine value={total > 0 ? done / total : 0} />
      </View>
    );
  }
  return (
    <Pressable onPress={() => void download(locale)} accessibilityRole="button" style={styles.offline}>
      <Ionicons name="arrow-down-circle-outline" size={22} color={palette.link} />
      <Txt size={error ? 17 : 19} style={styles.fill}>
        {error ? s.app.downloadFailed : s.audio.downloadForOffline}
      </Txt>
    </Pressable>
  );
}

function End({
  onAgain,
  closeThen,
}: {
  onAgain: () => void;
  closeThen: (next: () => void) => void;
}) {
  const { locale } = useLocale();
  const { playFrom } = useAudio();
  const s = useStrings().app;
  return (
    <View>
      <Txt size={28} bold accessibilityRole="header" style={styles.endTitle}>
        {s.allSixDone}
      </Txt>
      <Txt dim={0.85} style={styles.endThanks}>
        {s.thanksForListening}
      </Txt>
      <SolidButton
        label={s.shareApp}
        icon="share-outline"
        onPress={() => closeThen(() => void shareLink("Plain Dharma", SITE_ORIGIN))}
      />
      <Pressable
        onPress={() => {
          void playFrom(locale, SUTTAS[0]);
          onAgain();
        }}
        accessibilityRole="button"
        style={styles.again}
      >
        <Txt accent>{s.listenAgain}</Txt>
      </Pressable>
    </View>
  );
}

/** Opens the system share sheet. Android has no url field, so it goes in the text. */
export function shareLink(title: string, url: string) {
  return Share.share(
    Platform.OS === "ios" ? { message: title, url } : { title, message: `${title}\n${url}` },
  ).catch(() => {});
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  message: { paddingVertical: 48, textAlign: "center" },
  centered: { textAlign: "center" },
  track: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 44,
  },
  trackName: { flexShrink: 1, textAlign: "center" },
  scrub: { height: 32, justifyContent: "center", marginTop: 8 },
  times: { flexDirection: "row", justifyContent: "space-between" },
  tabular: { fontVariant: ["tabular-nums"] },
  transport: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 34,
    marginTop: 10,
    marginBottom: 14,
  },
  jump: { width: 52, height: 52, alignItems: "center", justifyContent: "center" },
  play: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  playGlyph: { marginLeft: 4 },
  settings: { flexDirection: "row", justifyContent: "space-between" },
  setting: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  next: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 64,
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  back: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48 },
  list: { maxHeight: 470 },
  talk: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  section: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    paddingLeft: 18,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  offline: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 56 },
  downloading: { paddingTop: 14, paddingBottom: 12, gap: 10 },
  downloadLine: { flexDirection: "row", justifyContent: "space-between" },
  endTitle: { textAlign: "center", marginTop: 14, marginBottom: 6 },
  endThanks: { textAlign: "center", marginBottom: 20 },
  again: { minHeight: 50, marginTop: 6, alignItems: "center", justifyContent: "center" },
});
