/**
 * A whole reader section rendered as ONE react-native-uitextview, so native iOS
 * selection can span across its paragraphs (iOS selection can't cross separate
 * text views — see sectionRuns.ts for the block→inline flattening and its
 * tradeoffs). Builds the section's styled runs, then hands them to the shared
 * SelectableRuns core which paints saved highlights and reports selections.
 */

import { useCallback, useMemo } from "react";
import { StyleSheet, type TextStyle } from "react-native";

import { SelectableRuns } from "./SelectableRuns";
import { sectionToRuns, type RunStyle } from "./sectionRuns";
import type { InlineHighlight, SelectionRect } from "@/components/MarkdownRenderer";
import { useLocale } from "@/i18n/LocaleContext";
import { useReadingPrefs } from "@/theme/ReadingPrefsContext";
import { useTheme } from "@/theme/ThemeContext";
import {
  BASE_FONT_SIZE,
  BASE_LINE_HEIGHT,
  CONTRAST_INK,
  readerFonts,
} from "@/theme/tokens";

export function SelectableSectionText({
  markdown,
  highlights,
  onPressHighlight,
  onSelectQuote,
  onSelectionCleared,
  onPressParagraph,
  reading = false,
}: {
  markdown: string;
  highlights: InlineHighlight[];
  onPressHighlight: (markId: string) => void;
  onSelectQuote: (quote: string, rect: SelectionRect) => void;
  onSelectionCleared: () => void;
  /**
   * Tap on prose: receives the tapped paragraph BLOCK's plain text (blocks are
   * the "\n\n"-separated units sectionToRuns fakes block layout with — a list
   * arrives as one block). Powers the source-peek sheet.
   */
  onPressParagraph?: (text: string) => void;
  /** The narration is on this section: its heading takes the accent colour. */
  reading?: boolean;
}) {
  const { theme, palette } = useTheme();
  const { scale, contrast, font } = useReadingPrefs();
  const { locale } = useLocale();

  const { runs, plainText } = useMemo(() => sectionToRuns(markdown), [markdown]);

  // Block ranges in plainText (split on the blank-line separators), so a raw
  // tap offset from SelectableRuns resolves to its enclosing paragraph block.
  const blocks = useMemo(() => {
    const out: { start: number; end: number; text: string }[] = [];
    let start = 0;
    for (;;) {
      const sep = plainText.indexOf("\n\n", start);
      const end = sep === -1 ? plainText.length : sep;
      if (end > start) out.push({ start, end, text: plainText.slice(start, end) });
      if (sep === -1) break;
      start = sep + 2;
    }
    return out;
  }, [plainText]);

  const onPressAt = useMemo(() => {
    if (!onPressParagraph) return undefined;
    return (rawOffset: number) => {
      const block = blocks.find((b) => rawOffset >= b.start && rawOffset < b.end);
      if (block) onPressParagraph(block.text.replace(/\s+/g, " ").trim());
    };
  }, [blocks, onPressParagraph]);

  const styles = useMemo(() => {
    const ink = CONTRAST_INK[theme][contrast];
    const fontSize = BASE_FONT_SIZE * scale;
    const lineHeight = fontSize * BASE_LINE_HEIGHT;
    const f = readerFonts(font, locale);
    // zh has one CJK family, so bold/heading come from weight, not a bold face.
    const boldWeight = f.boldWeight ? { fontWeight: f.boldWeight } : null;
    return StyleSheet.create({
      body: { color: ink, fontFamily: f.body, fontSize, lineHeight },
      bold: { fontFamily: f.bold, color: ink, ...boldWeight },
      italic: { fontFamily: f.italic },
      // Headings can't carry block margin inside a UITextView; keep them bold +
      // larger so they still read as headings.
      heading: {
        fontFamily: f.bold,
        color: reading ? palette.link : ink,
        fontSize: fontSize * 1.5,
        lineHeight: fontSize * 1.8,
        ...boldWeight,
      },
      link: { color: palette.link, textDecorationLine: "underline" as const },
      marker: { color: ink, fontFamily: f.body },
    });
  }, [theme, palette, scale, contrast, font, locale, reading]);

  const runStyle = useCallback(
    (s: RunStyle): TextStyle | undefined => {
      switch (s) {
        case "bold":
          return styles.bold;
        case "italic":
          return styles.italic;
        case "heading":
          return styles.heading;
        case "link":
          return styles.link;
        case "marker":
          return styles.marker;
        default:
          return undefined;
      }
    },
    [styles],
  );

  return (
    <SelectableRuns
      runs={runs}
      plainText={plainText}
      bodyStyle={styles.body}
      runStyle={runStyle}
      theme={theme}
      highlights={highlights}
      onPressHighlight={onPressHighlight}
      onSelectQuote={onSelectQuote}
      onSelectionCleared={onSelectionCleared}
      onPressAt={onPressAt}
    />
  );
}
