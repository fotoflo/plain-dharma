import { SUTTAS } from "@plain-dharma/content";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAudio } from "@/audio/AudioProvider";
import { talkMinutes } from "@/audio/manifest";
import { DecorativeBackground } from "@/components/DecorativeBackground";
import { usePlayer } from "@/components/player/PlayerSheet";
import { Playlist, SaveOffline } from "@/components/player/Playlist";
import { SolidButton } from "@/components/Sheet";
import { Txt } from "@/components/Txt";
import { useLocale } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { useTabBarInset, useTabBarScroll } from "@/navigation/TabBar";
import { useTheme } from "@/theme/ThemeContext";

/** The playlist as a page. Once something is loaded, the bar below has the controls. */
export default function ListenScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const onScroll = useTabBarScroll();
  const tabBarInset = useTabBarInset();
  const { locale } = useLocale();
  const { current, playFrom } = useAudio();
  const { openPlayer } = usePlayer();
  const s = useStrings();
  const total = SUTTAS.reduce((n, slug) => n + (talkMinutes(locale, slug) ?? 0), 0);

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <DecorativeBackground />
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingTop: insets.top + 20,
          paddingBottom: tabBarInset + 24,
          paddingHorizontal: 24,
        }}
      >
        <Txt size={34} leading={1.15} bold accessibilityRole="header">
          {s.audio.listen}
        </Txt>
        <Txt leading={1.4} dim={0.85} style={styles.lead}>
          {s.app.listenLead.replace("{n}", String(total))}
        </Txt>
        {current ? null : (
          <View style={styles.start}>
            <SolidButton
              icon="play"
              label={s.app.listenToAll}
              onPress={() => {
                void playFrom(locale, SUTTAS[0]);
                openPlayer();
              }}
            />
          </View>
        )}
        <Playlist />
        <SaveOffline />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  lead: { marginTop: 6, marginBottom: 12 },
  start: { marginTop: 6, marginBottom: 12 },
});
