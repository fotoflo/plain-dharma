import { isSuttaSlug } from "@plain-dharma/content";
import { isMoreSuttaSlug } from "@plain-dharma/content/more";
import { findSourceRow, hasSourceView, type SourceRow } from "@plain-dharma/content/source";
import { Ionicons } from "@expo/vector-icons";
import { NARRATABLE } from "@plain-dharma/content/narration";
import { Link, useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
// gesture-handler's ScrollView coordinates with nested Gesture.Pan recognizers
// (the plain RN ScrollView swallows the long-press-to-select drag). Same
// scrollTo ref API, so the audio-follow autoscroll below is unaffected.
import { ScrollView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AskSheet, findPassage, type Passage } from "@/ai-preview/AskSheet";
import { AI_PREVIEW } from "@/ai-preview/flag";
import { hasSampleAnswers } from "@/ai-preview/sampleAnswers";
import { useAudio } from "@/audio/AudioProvider";
import { talkMinutes } from "@/audio/manifest";
import { DecorativeBackground } from "@/components/DecorativeBackground";
import { MoreSuttaFooter } from "@/components/MoreSuttaFooter";
import { PlayerBar } from "@/components/player/PlayerBar";
import { shareLink, usePlayer } from "@/components/player/PlayerSheet";
import { HEADER_HEIGHT, ScreenHeader } from "@/components/ScreenHeader";
import { useSheet } from "@/components/Sheet";
import { SuttaEnd } from "@/components/SuttaEnd";
import { SourcePeek } from "@/components/SourcePeek";
import { TalkMenu } from "@/components/TalkMenu";
import { Txt } from "@/components/Txt";
import { getSuttaMarkdown, splitSections, type ContentSection } from "@/content/markdown";
import { getTalkHeader, isTalkSlug, talkWebPath } from "@/content/talk";
import { topicsOf } from "@/content/topics";
import { EnglishOnly, useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { savePlace } from "@/lib/place";
import { SITE_ORIGIN } from "@/lib/site";
import { useReadCounter } from "@/lib/useReadCounter";
import { GlobalNotesPanel } from "@/marginalia/GlobalNotesPanel";
import { MarginNotesPanel } from "@/marginalia/MarginNotesPanel";
import { NoteComposer } from "@/marginalia/NoteComposer";
import { SavePrompt } from "@/marginalia/SavePrompt";
import { SelectableSection, type SelectionResult } from "@/marginalia/SelectableSection";
import {
  SelectableTitle,
  TITLE_SECTION_ID,
  titleSectionMarkdown,
} from "@/marginalia/SelectableTitle";
import {
  SelectionToolbar,
  TOOLBAR_HEIGHT,
  TOOLBAR_WIDTH,
} from "@/marginalia/SelectionToolbar";
import { ShareSheet } from "@/marginalia/ShareSheet";
import { Toast } from "@/marginalia/Toast";
import { useSuttaMarginalia } from "@/marginalia/useSuttaMarginalia";
import { useReadingPrefs } from "@/theme/ReadingPrefsContext";
import { useTheme } from "@/theme/ThemeContext";
import { CONTRAST_BG, FONTS } from "@/theme/tokens";

const PAGE_PADDING = 24;

/** Where to scroll to for a passage, given its section's place on the page. */
const passageTop = (y: number, height: number, p: Passage) =>
  Math.max(0, y + height * p.fraction - 80);

export default function SuttaScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  if (slug && isMoreSuttaSlug(slug)) {
    return (
      <EnglishOnly>
        <Reader />
      </EnglishOnly>
    );
  }
  return <Reader />;
}

function Reader() {
  const { theme, palette } = useTheme();
  const { contrast } = useReadingPrefs();
  const insets = useSafeAreaInsets();
  const { locale } = useLocale();
  // `at` is the section to open on, from Home's "Carry on". `find` is a run of
  // the talk's words to open on, from the Ask tab.
  const { slug, at, find } = useLocalSearchParams<{ slug: string; at?: string; find?: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  // Home lists all the talks. From anywhere else, back is just "Back".
  const [fromHome] = useState(() => {
    const stack = navigation.getState();
    const before = stack?.routes[stack.index - 1];
    return !before || (before.name === "(tabs)" && !before.state?.index);
  });
  const s = useStrings().app;
  const { current, play, playFrom } = useAudio();
  const { openPlayer } = usePlayer();
  const menu = useSheet<"menu">();

  const scrollRef = useRef<ScrollView>(null);
  const positions = useRef<Record<string, number>>({});
  const heights = useRef<Record<string, number>>({});
  const didMount = useRef(false);
  const openAt = useRef(at);
  // Whether the reader, and not the app, last moved the page.
  const byHand = useRef(false);

  // AI preview only: the ask sheet, and the passage an answer pointed to.
  const [asking, setAsking] = useState(false);
  const [picked, setPicked] = useState<Passage | null>(null);

  // Global "all notes" list (every mark across all suttas), reachable from the
  // per-talk panel's footer — the reader is the home for the reader's own
  // content (see docs/architecture/more-tab-refactor.md).
  const [showAllNotes, setShowAllNotes] = useState(false);

  // Source peek: tap a paragraph → bottom sheet with the root Pāli + Sujato's
  // translation for that passage (EN-only; alignment data drives availability).
  const [peek, setPeek] = useState<SourceRow | null>(null);

  // Margin Notes for this sutta. `slug` may be invalid (handled below) — pass a
  // safe fallback so the hook order stays stable; we only render its UI when the
  // slug is valid.
  const safeSlug = slug && isTalkSlug(slug) ? slug : "";
  // Set for the six core talks: the ones with audio and a Pāli source view.
  const coreSlug = slug && isSuttaSlug(slug) ? slug : undefined;
  const mn = useSuttaMarginalia(safeSlug, locale);

  // The section the narration is on. Section ids repeat between talks
  // ("opening"), so only follow the audio while it is on this talk.
  const activeId = current && current.slug === coreSlug ? current.sectionId : undefined;

  // Remember the section at the top of the page, for "Carry on".
  const rememberPlace = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!safeSlug) return;
      const y = e.nativeEvent.contentOffset.y + 80;
      let top = "opening";
      let best = -1;
      for (const [id, pos] of Object.entries(positions.current)) {
        if (pos <= y && pos > best) {
          best = pos;
          top = id;
        }
      }
      savePlace(safeSlug, top);
    },
    [safeSlug],
  );
  useEffect(() => {
    if (safeSlug) savePlace(safeSlug, openAt.current ?? "opening");
  }, [safeSlug]);

  const toolbarVisibleRef = useRef(false);

  // Follow the audio: scroll to the section it just moved to. Skip the first
  // run so we don't yank the page on load.
  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    // Moving the page would drop a selection the reader is making.
    if (!activeId || toolbarVisibleRef.current) return;
    const y = positions.current[activeId];
    if (y != null) {
      byHand.current = false;
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 2), animated: true });
    }
  }, [activeId]);

  const scrollToAnchor = useCallback((anchor: string) => {
    const y = positions.current[anchor];
    if (y != null) scrollRef.current?.scrollTo({ y: Math.max(0, y - 2), animated: true });
  }, []);

  // Section list + selection callbacks are memoized/stable so opening the
  // toolbar (a state change) doesn't hand SelectableSection new props and
  // re-render the UITextView subtree — which would drop the live native
  // selection mid-gesture. `mn.onSelect`/`beginEdit`/`closeSelection` are
  // already stable (useCallback in the hook); we resolve the section from the
  // reported sectionId rather than closing over the mapped `sec`.
  const { onSelect: mnOnSelect, beginEdit, closeSelection, marksForSlug } = mn;

  // zh readers can view Traditional (繁體); convert the canonical (Simplified)
  // content to the display script. toDisplay is identity outside zh+繁體, so en
  // and 简体 are untouched. Converting the section markdown here (not deeper)
  // keeps the rendered text and the marginalia selection text in the same
  // script — onSelect folds the selection back to Simplified for storage.
  const { toDisplay } = useZhConvert();

  const contentSections = useMemo(
    () =>
      safeSlug
        ? splitSections(getSuttaMarkdown(locale, safeSlug)).map((s) => ({
            ...s,
            markdown: toDisplay(s.markdown),
          }))
        : [],
    [safeSlug, locale, toDisplay],
  );

  const found = useMemo(
    () => (AI_PREVIEW && find ? findPassage(contentSections, find) : null),
    [find, contentSections],
  );
  const passage = picked ?? found;

  const recordPos = useCallback(
    (id: string) => (e: LayoutChangeEvent) => {
      const { y, height } = e.nativeEvent.layout;
      positions.current[id] = y;
      heights.current[id] = height;
      // Text above can still grow as it is measured, so land again if it moves.
      if (byHand.current) return;
      if (id === found?.sectionId) {
        scrollRef.current?.scrollTo({ y: passageTop(y, height, found), animated: false });
      } else if (id === openAt.current && id !== "opening") {
        scrollRef.current?.scrollTo({ y: Math.max(0, y - 2), animated: false });
      }
    },
    [found],
  );

  const startAt = Math.max(0, contentSections.findIndex((sec) => sec.id === at));
  const reading = useReadCounter({
    id: safeSlug,
    locale,
    characters: contentSections.slice(startAt).reduce((n, sec) => n + sec.markdown.length, 0),
    resumed: at != null || find != null,
  });
  const onStop = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    rememberPlace(e);
    if (byHand.current) reading.onStop(e);
  };

  // The title block (kicker + title + subtitle) is selectable too, as a
  // synthetic section anchored to TITLE_SECTION_ID so its highlights round-trip
  // through the same marginalia engine as the prose.
  const titleSection = useMemo<ContentSection | null>(() => {
    if (!safeSlug) return null;
    const m = getTalkHeader(locale, safeSlug);
    return {
      id: TITLE_SECTION_ID,
      markdown: toDisplay(
        titleSectionMarkdown(m.kicker, m.title, m.subtitle),
      ),
    };
  }, [safeSlug, locale, toDisplay]);

  const handlePressHighlight = useCallback(
    (id: string) => {
      const mark = marksForSlug.find((m) => m.id === id);
      if (mark) beginEdit(mark);
    },
    [marksForSlug, beginEdit],
  );

  const handleSelect = useCallback(
    (result: SelectionResult) => {
      const sec =
        result.sectionId === TITLE_SECTION_ID
          ? titleSection
          : contentSections.find((s) => s.id === result.sectionId);
      if (sec) mnOnSelect(result, sec);
    },
    [contentSections, titleSection, mnOnSelect],
  );

  // Source peek tap handler. Stable across toolbar-open re-renders (the memo
  // guard on SelectableSection needs that), so the live toolbar state is read
  // through a ref: a tap-away that dismisses an active selection must not ALSO
  // pop the peek sheet.
  useEffect(() => {
    toolbarVisibleRef.current = mn.toolbarVisible;
  }, [mn.toolbarVisible]);
  const canPeek = !!coreSlug && hasSourceView(locale, coreSlug);
  const handlePressParagraph = useCallback(
    (text: string) => {
      if (toolbarVisibleRef.current || !coreSlug) return;
      const row = findSourceRow(locale, coreSlug, text);
      if (row) setPeek(row);
    },
    [locale, coreSlug],
  );

  const screenBg = CONTRAST_BG[theme][contrast] ?? palette.bg;

  if (!slug || !isTalkSlug(slug)) {
    return (
      <View style={[styles.center, { backgroundColor: palette.bg }]}>
        <Text style={{ color: palette.ink, fontFamily: FONTS.serif }}>Not found.</Text>
        <Link href="/" style={{ color: palette.link, marginTop: 12 }}>
          ← {s.allTalks}
        </Link>
      </View>
    );
  }

  const meta = getTalkHeader(locale, slug);
  const minutes = coreSlug ? talkMinutes(locale, coreSlug) : null;

  // Carries on if this talk is the one loaded. Otherwise the six start here.
  const listen = (talk: NonNullable<typeof coreSlug>) => {
    if (current?.slug === talk && current.locale === locale) play();
    else void playFrom(locale, talk, at);
    openPlayer();
  };

  const showPassage = (p: Passage) => {
    setAsking(false);
    setPicked(p);
    const { [p.sectionId]: y = 0 } = positions.current;
    const { [p.sectionId]: height = 0 } = heights.current;
    scrollRef.current?.scrollTo({ y: passageTop(y, height, p), animated: true });
  };

  // Toolbar geometry (web parity): the toolbar is a screen-absolute overlay
  // anchored to the selection's window-coordinate rect — centred over the
  // selection, clamped to the viewport, floating just above it and flipping
  // below when it would clip the top (under the safe-area inset).
  const screen = Dimensions.get("window");
  const toolbarPos = mn.toolbar
    ? (() => {
        const r = mn.toolbar;
        const centerX = r.x + r.width / 2;
        const left = Math.min(
          Math.max(centerX - TOOLBAR_WIDTH / 2, 8),
          screen.width - TOOLBAR_WIDTH - 8,
        );
        const above = r.y - TOOLBAR_HEIGHT - 8;
        const top = above < insets.top + HEADER_HEIGHT + 8 ? r.y + r.height + 8 : above;
        return { left, top };
      })()
    : null;

  return (
    <View style={{ flex: 1, backgroundColor: screenBg }}>
      <DecorativeBackground />
      <ScreenHeader back={fromHome ? s.allTalks : s.back} onMenu={() => menu.open("menu")} />
      <ScrollView
        ref={scrollRef}
        style={{ backgroundColor: "transparent" }}
        onScrollBeginDrag={() => {
          openAt.current = undefined;
          byHand.current = true;
        }}
        onScrollEndDrag={onStop}
        onMomentumScrollEnd={onStop}
        onLayout={reading.onViewLayout}
        contentContainerStyle={{
          paddingTop: 22,
          paddingBottom: insets.bottom + 48,
          paddingHorizontal: PAGE_PADDING,
        }}
      >
        <View onLayout={recordPos(TITLE_SECTION_ID)}>
          <SelectableTitle
            kicker={meta.kicker && toDisplay(meta.kicker)}
            title={toDisplay(meta.title)}
            subtitle={toDisplay(meta.subtitle)}
            highlights={titleSection ? mn.inlineHighlightsFor(titleSection) : []}
            onPressHighlight={handlePressHighlight}
            onSelect={handleSelect}
            onSelectionCleared={closeSelection}
          />
        </View>

        {coreSlug && minutes ? (
          <Pressable
            onPress={() => listen(coreSlug)}
            accessibilityRole="button"
            accessibilityLabel={s.listenMinutes.replace("{n}", String(minutes))}
            style={styles.listen}
          >
            <Ionicons name="play" size={18} color={palette.link} />
            <Txt accent>{s.listenMinutes.replace("{n}", String(minutes))}</Txt>
          </Pressable>
        ) : (
          <View style={styles.gap} />
        )}

        {contentSections.map((sec) => {
          const marks = mn.inlineHighlightsFor(sec);
          const inline =
            passage?.sectionId === sec.id
              ? [...marks, { markId: "ask", quote: passage.quote, color: "amber" }]
              : marks;
          const marked = mn.markedAnchors.has(sec.id);
          // Inline shading is the primary affordance (web parity). The accent
          // rail is only a fallback for a marked section whose quote couldn't be
          // resolved into a render leaf (e.g. a cross-style quote — see the
          // parity note in useSuttaMarginalia).
          const railFallback = marked && inline.length === 0;
          return (
            <View
              key={sec.id}
              onLayout={recordPos(sec.id)}
              style={[
                railFallback && {
                  borderLeftWidth: 3,
                  borderLeftColor: palette.accent,
                  paddingLeft: 12,
                  marginLeft: -15,
                  backgroundColor: palette.accent + "12",
                },
              ]}
            >
              <SelectableSection
                section={sec}
                highlights={inline}
                onPressHighlight={handlePressHighlight}
                onSelect={handleSelect}
                onSelectionCleared={closeSelection}
                onPressParagraph={canPeek ? handlePressParagraph : undefined}
                reading={sec.id === activeId}
              />
            </View>
          );
        })}

        <SuttaEnd id={slug} topics={topicsOf(slug)} onLayout={reading.onEndLayout} />

        {isMoreSuttaSlug(slug) ? <MoreSuttaFooter slug={slug} /> : null}
      </ScrollView>

      {/* Selection toolbar — a screen-absolute overlay anchored to the
          selection's window-coordinate rect (sibling of the ScrollView, not a
          child, so it positions in window space and stays above the content). */}
      {mn.toolbarVisible && toolbarPos && (
        <SelectionToolbar
          anchor={toolbarPos}
          onHighlight={mn.highlightSelection}
          onNote={mn.noteFromSelection}
          onCopy={mn.copyFromSelection}
          onShare={mn.shareFromSelection}
        />
      )}

      <PlayerBar bottomInset={insets.bottom} />

      <TalkMenu
        visible={menu.visible}
        onClose={menu.close}
        onClosed={menu.onClosed}
        onListen={coreSlug ? () => menu.closeThen(() => listen(coreSlug)) : undefined}
        onAsk={
          AI_PREVIEW && locale === "en" && hasSampleAnswers(slug)
            ? () => menu.closeThen(() => setAsking(true))
            : undefined
        }
        onShare={() =>
          menu.closeThen(() => void shareLink(meta.title, `${SITE_ORIGIN}${talkWebPath(slug)}`))
        }
        onNotes={() => menu.closeThen(() => mn.setPanelOpen(true))}
        notes={mn.marksForSlug.length}
        onNarrate={
          coreSlug && NARRATABLE.includes(coreSlug)
            ? () =>
                menu.closeThen(() =>
                  router.push({ pathname: "/narrate/[slug]", params: { slug: coreSlug } }),
                )
            : undefined
        }
      />

      {AI_PREVIEW ? (
        <AskSheet
          visible={asking}
          slug={slug}
          onClose={() => setAsking(false)}
          onPassage={(fragment) => {
            const p = findPassage(contentSections, fragment);
            if (p) showPassage(p);
          }}
        />
      ) : null}

      <MarginNotesPanel
        visible={mn.panelOpen}
        title="Notes on this talk"
        marks={mn.marksForSlug}
        signedIn={mn.signedIn}
        email={mn.email}
        onClose={() => mn.setPanelOpen(false)}
        onEdit={(m) => {
          mn.setPanelOpen(false);
          mn.beginEdit(m);
        }}
        onRemove={(id) => mn.remove(id)}
        onShare={(m) => {
          mn.setPanelOpen(false);
          mn.shareMark(m);
        }}
        onJump={(m) => {
          mn.setPanelOpen(false);
          scrollToAnchor(m.anchor);
        }}
        onSignOut={() => {
          mn.setPanelOpen(false);
          void mn.signOut();
        }}
        onShowAll={() => {
          mn.setPanelOpen(false);
          setShowAllNotes(true);
        }}
      />

      <GlobalNotesPanel visible={showAllNotes} onClose={() => setShowAllNotes(false)} />

      <NoteComposer
        visible={mn.composerVisible}
        quote={mn.composerQuote}
        initialNote={mn.composerInitialNote}
        initialColor={mn.composerInitialColor}
        onSave={mn.saveComposer}
        onCancel={mn.closeComposer}
      />

      <ShareSheet visible={mn.share != null} payload={mn.share} onClose={mn.closeShare} />

      <SavePrompt
        visible={mn.savePromptVisible}
        onSend={mn.onSavePromptSend}
        onDismiss={mn.dismissSavePrompt}
      />

      <Toast message={mn.toast} />

      {coreSlug ? <SourcePeek row={peek} slug={coreSlug} onClose={() => setPeek(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  listen: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, marginBottom: 8 },
  gap: { height: 16 },
});
