import { getMoreSutta, type MoreSuttaSlug } from "@plain-dharma/content/more";
import { getMorePali } from "@plain-dharma/content/more-pali";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/theme/ThemeContext";
import { FONTS } from "@/theme/tokens";

/** Below an extra talk, as on the website: the Pāli, folded away, and other versions. */
export function MoreSuttaFooter({ slug }: { slug: MoreSuttaSlug }) {
  const { palette } = useTheme();
  const [open, setOpen] = useState(false);
  // SuttaCentral is always the first.
  const { links } = getMoreSutta(slug);

  return (
    <View style={[styles.wrap, { borderColor: palette.divider }]}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        hitSlop={8}
      >
        <Text style={{ color: palette.ink, fontFamily: FONTS.serif, fontSize: 22 }}>
          {open ? "▾" : "▸"} The original Pāli
        </Text>
      </Pressable>
      {open ? (
        <>
          {getMorePali(slug).map((paragraph, i) => (
            <Text
              key={i}
              accessibilityLanguage="pi"
              style={[styles.pali, { color: palette.ink, fontFamily: FONTS.serif }]}
            >
              {paragraph}
            </Text>
          ))}
          <Text style={[styles.fine, { color: palette.ink }]}>
            Mahāsaṅgīti edition, via{" "}
            <Text
              accessibilityRole="link"
              suppressHighlighting
              onPress={() => void WebBrowser.openBrowserAsync(`${links[0].url}/pli/ms`)}
              style={{ color: palette.link, textDecorationLine: "underline" }}
            >
              SuttaCentral
            </Text>
            . Public domain (CC0).
          </Text>
        </>
      ) : null}

      <View style={[styles.links, { borderColor: palette.divider }]}>
        <Text style={[styles.linksLabel, { color: palette.ink }]}>
          Compare with other versions:
        </Text>
        {links.map((l) => (
          <Text
            key={l.url}
            accessibilityRole="link"
            onPress={() => void WebBrowser.openBrowserAsync(l.url)}
            style={[styles.link, { color: palette.link, fontFamily: FONTS.serif }]}
          >
            {l.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderTopWidth: 1, marginTop: 48, paddingTop: 24 },
  pali: { fontSize: 16, lineHeight: 26, opacity: 0.8, marginTop: 16 },
  fine: { fontSize: 12, lineHeight: 18, opacity: 0.65, marginTop: 20 },
  links: { borderTopWidth: 1, marginTop: 28, paddingTop: 20 },
  linksLabel: { fontSize: 14, opacity: 0.7, marginBottom: 4 },
  link: { fontSize: 16, paddingVertical: 8 },
});
