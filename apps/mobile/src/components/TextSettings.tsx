import { Pressable, StyleSheet, View } from "react-native";

import { useLocale } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import type { ChineseScript } from "@/i18n/zhScript";
import { useReadingPrefs } from "@/theme/ReadingPrefsContext";
import { useTheme, type ThemeMode } from "@/theme/ThemeContext";
import type { Contrast, ReadingFont, ReadingSize } from "@/theme/tokens";

import { Txt } from "./Txt";

type Option<T> = { value: T; label: string; size?: number; a11y?: string };

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
}) {
  const { palette } = useTheme();
  return (
    <View style={styles.group}>
      <Txt size={16} dim={0.75} style={styles.label}>
        {label}
      </Txt>
      <View style={[styles.track, { borderColor: palette.sheetLine }]}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(o.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${label}, ${o.a11y ?? o.label}`}
              style={[styles.seg, on && { backgroundColor: palette.accentStrong }]}
            >
              <Txt size={o.size ?? 15} color={on ? palette.onAccent : undefined}>
                {o.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Size, contrast, font, script (Chinese) and theme, as rows in the "•••" menu. */
export function TextSettings() {
  const { palette, mode, setMode } = useTheme();
  const { size, contrast, font, setSize, setContrast, setFont } = useReadingPrefs();
  const { locale, script, setScript } = useLocale();
  const strings = useStrings();
  const s = strings.readingControls;

  return (
    <View style={[styles.wrap, { borderColor: palette.sheetLine }]}>
      <Segmented<ReadingSize>
        label={s.sectionSize}
        value={size}
        onChange={setSize}
        options={[
          { value: "sm", label: "A", size: 14, a11y: s.sizeSmall },
          { value: "md", label: "A", size: 17, a11y: s.sizeMedium },
          { value: "lg", label: "A", size: 20, a11y: s.sizeLarge },
          { value: "xl", label: "A", size: 24, a11y: s.sizeExtraLarge },
        ]}
      />
      <Segmented<Contrast>
        label={s.sectionContrast}
        value={contrast}
        onChange={setContrast}
        options={[
          { value: "low", label: s.contrastLow },
          { value: "med", label: s.contrastMed },
          { value: "high", label: s.contrastHigh },
        ]}
      />
      <Segmented<ReadingFont>
        label={s.sectionFont}
        value={font}
        onChange={setFont}
        options={[
          { value: "serif", label: s.fontSerif },
          { value: "accessible", label: s.fontAccessible },
        ]}
      />
      {locale === "zh" ? (
        <Segmented<ChineseScript>
          label={script === "hant" ? "簡繁" : "简繁"}
          value={script}
          onChange={setScript}
          options={[
            { value: "hans", label: "简体" },
            { value: "hant", label: "繁體" },
          ]}
        />
      ) : null}
      <Segmented<ThemeMode>
        label={s.sectionTheme}
        value={mode}
        onChange={setMode}
        options={[
          { value: "light", label: strings.more.themeLight },
          { value: "dark", label: strings.more.themeDark },
          { value: "system", label: strings.more.themeAuto },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 4, paddingTop: 12 },
  group: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52 },
  label: { width: 72 },
  track: { flex: 1, flexDirection: "row", borderWidth: 1, borderRadius: 23 },
  seg: { flex: 1, minHeight: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
