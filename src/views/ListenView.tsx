import { SolidIcon } from "@/components/icons";
import { ListenToAll, PlayFromLink } from "@/components/player/ListenButton";
import { PlaylistList } from "@/components/player/PlaylistList";
import { Wash } from "@/components/Wash";
import type { Locale } from "@/content";
import { getPlaylist } from "@/content/audio";
import { minutesOf } from "@/lib/playlist";
import { getStrings } from "@plain-dharma/content/strings";

/** The six talks to hear, one after another. The bar at the foot of the page has the controls. */
export async function ListenView({ locale }: { locale: Locale }) {
  const s = getStrings(locale);
  const playlist = await getPlaylist(locale);
  return (
    <div className="relative mx-auto w-full max-w-2xl overflow-hidden px-6 py-16 sm:py-20">
      <Wash size="md" position="top-right" intensity={0.09} />
      <div className="relative">
        <h1 className="font-serif text-4xl leading-tight text-ink sm:text-5xl">{s.audio.listen}</h1>
        {playlist && (
          <>
            <PlayFromLink playlist={playlist} />
            <p className="mt-3 font-serif text-lg leading-relaxed text-ink/80">
              {s.app.listenLead.replace("{n}", String(minutesOf(playlist)))}
            </p>
            <ListenToAll
              playlist={playlist}
              className="mt-5 inline-flex items-center gap-2.5 rounded-full bg-accent-strong px-6 py-3 font-sans text-base font-medium text-white hover:opacity-90"
            >
              <SolidIcon name="play" /> {s.app.listenToAll}
            </ListenToAll>
            <div className="mt-6">
              <PlaylistList playlist={playlist} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
