import { Linking, Text } from "react-native";
import * as WebBrowser from "expo-web-browser";

import { split } from "@/lib/addresses";
import { useTheme } from "@/theme/ThemeContext";

/** Text with its web and email addresses tappable. Goes inside a Text. */
export function Linked({ children }: { children: string }) {
  const { palette } = useTheme();
  return split(children).map(({ text, url }, i) =>
    url ? (
      <Text
        key={i}
        accessibilityRole="link"
        suppressHighlighting
        onPress={() => void open(url)}
        style={{ color: palette.link, textDecorationLine: "underline" }}
      >
        {text}
      </Text>
    ) : (
      text
    ),
  );
}

async function open(url: string) {
  try {
    if (url.startsWith("mailto:")) await Linking.openURL(url);
    else await WebBrowser.openBrowserAsync(url);
  } catch {
    // No mail app, or a page is already open.
  }
}
