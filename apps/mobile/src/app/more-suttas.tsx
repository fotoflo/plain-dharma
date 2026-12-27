import { getMeta } from "@plain-dharma/content";
import {
  getMoreSutta,
  MORE_SUTTA_GROUPS,
  PATH_STEPS,
  type MoreSuttaSlug,
  type PathStep,
} from "@plain-dharma/content/more";
import { Link, type Href } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { SubScreen } from "@/components/SubScreen";
import { useTheme } from "@/theme/ThemeContext";
import { FONTS } from "@/theme/tokens";

type Row = { slug: string; title: string; teaser: string };

const extra = (slug: MoreSuttaSlug): Row => getMoreSutta(slug);

function talksFor(step: PathStep): Row[] {
  const more = step.suttas.map(extra);
  return step.core ? [getMeta("en", step.core), ...more] : more;
}

function TalkRow({ talk }: { talk: Row }) {
  const { palette } = useTheme();
  return (
    <Link href={`/${talk.slug}` as Href} asChild>
      <Pressable accessibilityRole="link" style={styles.talk}>
        <Text style={{ color: palette.link, fontFamily: FONTS.serif, fontSize: 20, lineHeight: 26 }}>
          {talk.title} →
        </Text>
        <Text style={[styles.teaser, { color: palette.ink, fontFamily: FONTS.serifItalic }]}>
          {talk.teaser}
        </Text>
      </Pressable>
    </Link>
  );
}

// The website's /path and /more-suttas on one screen. English only, like the
// talks themselves, so the copy matches those pages and isn't in strings.ts.
export default function MoreSuttasScreen() {
  const { palette } = useTheme();
  const lead = [styles.lead, { color: palette.ink, fontFamily: FONTS.serifItalic }];
  const heading = [styles.heading, { color: palette.ink, fontFamily: FONTS.serifBold }];

  return (
    <SubScreen kicker="Beyond the six" title="More Suttas" back="← All talks" backTo="/">
      <Text style={lead}>
        Plain-English translations beyond the six in the book. Each comes with the original Pāli.
      </Text>

      <Text style={heading}>The Eightfold Path</Text>
      <Text style={lead}>
        In his first talk, the Buddha named eight steps. Here’s a talk for each one.
      </Text>
      <View style={[styles.list, { borderColor: palette.divider }]}>
        {PATH_STEPS.map((step) => {
          const talks = talksFor(step);
          return (
            <View key={step.slug} style={[styles.row, { borderColor: palette.divider }]}>
              <Text style={[styles.stepName, { color: palette.ink }]}>
                {step.number} · {step.name.toUpperCase()}
              </Text>
              <Text style={[styles.stepTitle, { color: palette.ink, fontFamily: FONTS.serif }]}>
                {step.title}
              </Text>
              {talks.length ? (
                talks.map((talk) => <TalkRow key={talk.slug} talk={talk} />)
              ) : (
                <Text style={[styles.teaser, { color: palette.ink, fontFamily: FONTS.serifItalic }]}>
                  A talk for this step is coming.
                </Text>
              )}
            </View>
          );
        })}
      </View>

      {MORE_SUTTA_GROUPS.map((group) => (
        <View key={group.title}>
          <Text style={heading}>{group.title}</Text>
          {group.suttas.map((slug) => (
            <TalkRow key={slug} talk={extra(slug)} />
          ))}
        </View>
      ))}
    </SubScreen>
  );
}

const styles = StyleSheet.create({
  lead: { fontSize: 17, lineHeight: 25, opacity: 0.75, marginTop: 6 },
  heading: { fontSize: 24, lineHeight: 30, marginTop: 40 },
  list: { borderTopWidth: 1, marginTop: 20 },
  row: { borderBottomWidth: 1, paddingVertical: 20 },
  stepName: { fontSize: 11, letterSpacing: 1, opacity: 0.7 },
  stepTitle: { fontSize: 21, lineHeight: 27, marginTop: 6 },
  talk: { paddingVertical: 10 },
  teaser: { fontSize: 16, lineHeight: 23, opacity: 0.7, marginTop: 4 },
});
