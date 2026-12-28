import { useRouter } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AskPanel } from "@/ai-preview/AskPanel";
import { ACROSS_TALKS } from "@/ai-preview/sampleAnswers";
import { DecorativeBackground } from "@/components/DecorativeBackground";
import { useTabBarInset } from "@/navigation/TabBar";
import { useTheme } from "@/theme/ThemeContext";

/** Questions about all the talks at once. In the tab bar only with the AI preview on. */
export default function AskScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarInset = useTabBarInset();
  const router = useRouter();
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
          lead="AI answers from the talks and shows you where."
          reading="Reading the talks…"
          samples={ACROSS_TALKS}
          noAnswer="None of these talks say."
          onPassage={({ talk, find }) => {
            if (talk) router.push({ pathname: "/[slug]", params: { slug: talk, find } });
          }}
        />
      </ScrollView>
    </View>
  );
}
