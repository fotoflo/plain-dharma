import { TalkCard } from "@/components/talk/TalkCard";
import { Wash } from "@/components/Wash";
import { isSuttaSlug, type Locale } from "@/content";
import { getPlaylist } from "@/content/audio";
import { minutesOf } from "@/lib/playlist";
import { talksAt, topicLabel, topicSlug } from "@plain-dharma/content/topics";

/** Every talk in one category, or with one tag. */
export async function TopicView({ locale, topic }: { locale: Locale; topic: string }) {
  const playlist = await getPlaylist(locale);
  return (
    <div className="relative mx-auto w-full max-w-4xl overflow-hidden px-6 py-16 sm:py-20">
      <Wash size="md" position="top-left" intensity={0.09} />
      <div className="relative">
        <h1 className="font-serif text-4xl leading-tight text-ink sm:text-5xl">{topicLabel(locale, topic)}</h1>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {talksAt(locale, topicSlug(topic)).map((slug) => (
            <li key={slug}>
              <TalkCard
                locale={locale}
                slug={slug}
                minutes={playlist && isSuttaSlug(slug) ? minutesOf(playlist, slug) : undefined}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
