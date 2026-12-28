import { type SuttaSlug } from "@plain-dharma/content";
import { assetUrl } from "@plain-dharma/content/assets";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { useTheme } from "@/theme/ThemeContext";

// Streams the transparent PNG illustration from the public Supabase CDN
// (expo-image caches to disk). Dark mode loads the `{slug}-dark.png` variant
// (the same pair the web uses), so the art reads against the navy night sky
// instead of the cream paper.
export function SuttaIllustration({
  slug,
  size,
}: {
  slug: SuttaSlug;
  size: number;
}) {
  const { theme } = useTheme();
  const file = theme === "dark" ? `${slug}-dark` : slug;
  return (
    <View style={[styles.frame, { width: size, height: size }]}>
      <Image
        source={assetUrl(`illustrations/${file}.png`)}
        style={{ width: size * ZOOM, height: size * ZOOM }}
        contentFit="contain"
        transition={200}
        alt=""
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

/** The art has a wide empty margin. This crops most of it off. */
const ZOOM = 1.25;

const styles = StyleSheet.create({
  frame: { overflow: "hidden", alignItems: "center", justifyContent: "center" },
});
