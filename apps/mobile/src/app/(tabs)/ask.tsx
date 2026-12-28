import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { askSuttas } from "@/ai-preview/ask";
import { AskPanel } from "@/ai-preview/AskPanel";
import { EngineSwitch, useEngine } from "@/ai-preview/EngineSwitch";
import { useIsOwner } from "@/ai-preview/useIsOwner";
import { DecorativeBackground } from "@/components/DecorativeBackground";
import { useTabBarInset } from "@/navigation/TabBar";
import { useTheme } from "@/theme/ThemeContext";

const QUESTIONS = [
  "How do I stop being angry?",
  "Which jobs should I stay out of?",
  "When is it right to tell someone a hard truth?",
];

/** Questions about all the suttas at once. Puku answers, and only the owner can pick Claude. */
export default function AskScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarInset = useTabBarInset();
  const router = useRouter();
  const [engine, setEngine] = useEngine();
  const owner = useIsOwner();
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <DecorativeBackground />
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          paddingTop: insets.top + 20,
          paddingBottom: tabBarInset + 24,
          paddingHorizontal: 24,
        }}
      >
        <AskPanel
          page
          title="Ask"
          lead="AI answers from over 4,000 suttas and shows you where."
          reading="Searching the suttas…"
          questions={QUESTIONS}
          ask={(question, signal) => askSuttas(question, signal, owner ? engine : undefined)}
          privacy={
            owner && engine === "claude"
              ? "Your question goes to Claude, an AI made by Anthropic, through your own Mac."
              : undefined
          }
          extra={owner ? <EngineSwitch engine={engine} onPick={setEngine} /> : null}
          from="From the suttas"
          note="The quotes are word for word from the translations."
          onPassage={({ talk, find, link }) => {
            if (talk) router.push({ pathname: "/[slug]", params: { slug: talk, find } });
            else if (link) void WebBrowser.openBrowserAsync(link);
          }}
        />
      </ScrollView>
    </View>
  );
}
