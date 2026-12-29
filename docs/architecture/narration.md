# Reader narration

*Last updated: 29 Dec 2026*

Readers record a talk in the app and send it to Alex. Why, and what comes next: [the plan](../plans/narrators.md).

## Flow

1. ••• → **Narrate this talk** → `apps/mobile/src/app/narrate/[slug].tsx`. Every talk and sutta has the row, for every reader, beside Listen where there is audio.
2. Recording: a new file at every section break, with a time mark at each paragraph. **Go back** drops the unfinished paragraph and reads the one before it again, carrying on from there. The earlier reading stays as an older take, and the newest is chosen.
3. Send: `narration-submit` checks the details and returns upload links, the phone uploads, `narration-complete` confirms every file and emails Alex and the narrator.
4. Status is then `sent` in `public.narrations`. Nothing in the app plays it. Publishing an approved reading is not built yet.

## What can be recorded

- **The six core talks**, in English and Chinese, and **the extra talks**, in English. The words come from the app.
- **Any other sutta**, in Bhikkhu Sujato's words (CC0), by its uid. The `sutta` function sends the text, and a copy is kept in the recording folder so a reader can carry on without a connection. It has no headings, so `buildTextScript` cuts it into sections of about 8,000 characters.
- **Not the AI drafts** nobody has reviewed: no reader sees them, and the `sutta` function never sends one.
- **Not DN 1, 2, 16 and 33.** `canNarrate` stops at 60,000 characters, about 70 minutes, because the server takes 200 MB at a time (about 100 minutes).

`TALKS` in `rules.ts` must list every published talk. `pnpm check-narration` fails if it doesn't. After adding one, deploy `narration-submit` before the app.

**Room:** a minute is about 1.9 MB, and the server takes no more once storage reaches 950 MB. On 29 December 2026 storage held 732 MB, so there was room for about 113 minutes from all readers together. 502 MB of it is the bucket `assets`, the old copies of files the site now serves from Cloudflare.

## Files

| File | Role |
|---|---|
| `packages/content/narration.ts` | Pure logic: sections and paragraphs, takes, what gets sent. Checked by `pnpm check-narration` |
| `apps/mobile/src/audio/recording-session.ts` | Shares the one iOS audio session between player and recorder |
| `apps/mobile/src/narration/useNarrationRecorder.ts` | The recorder: countdown, marks, new file per section, interruptions |
| `apps/mobile/src/narration/useTakePlayer.ts` | Plays ranges of files in order |
| `apps/mobile/src/narration/store.ts` | `project.json` and recordings in the document folder |
| `apps/mobile/src/narration/submit.ts` | Upload, safe to retry |
| `supabase/functions/_shared/` | `rules.ts` (validation, limits, alert levels) and `server.ts` (storage, email, Slack) |
| `supabase/functions/storage-watch/` | Daily storage alert, and resends notices that failed |

## Rules that are easy to break

1. **Open the mic only through `recording-session.ts`.** Afterwards the session must go back to playback, or talks can come out of the earpiece. Never deactivate it: `react-native-track-player` remembers whether it is active and would not turn it back on.
2. **Remote play is ignored while recording** (`apps/mobile/src/audio/service.ts`). A press on headphones would otherwise switch the phone out of record mode mid-sentence.
3. **`expo-audio` pauses the recorder on a phone call and may resume it by itself.** The recorder watches for that and stops, keeping the finished paragraphs.
4. **Changing a talk's text retires the takes of the paragraphs that changed.** Each take stores a hash of the words that were on screen.
5. **Changing the release wording means a new `RELEASE_VERSION`**, added to `RELEASES` in `rules.ts` and deployed before the app that sends it.
6. **Any edit after sending starts a new submission.**
7. **One file can hold two readings of a paragraph**, after going back. Take ids stay unique because `addRecording` numbers the repeats; never build one from file and paragraph alone.
8. **Paragraph ids are saved on people's phones.** Adding a line to the middle of a section shifts the ids after it and drops their takes. Give it a named id instead, as `title/name` (the traditional name) does.
9. The sound check limits in `SoundCheck.tsx` are guesses. Tune them against real recordings.

## Deploy (once, before a build that can send)

1. In Supabase, set the function secrets `RESEND_API_KEY` and `CRON_SECRET` (any long random string). `CONTACT_TO_EMAIL` and `SLACK_WEBHOOK_URL` are optional.
2. Run `supabase/migrations/20261225000000_narrations.sql`, with `supabase db push` or in the SQL editor.
3. Deploy the functions. Narrators have no account, so the token check is off:
   ```bash
   for f in narration-submit narration-complete storage-watch; do
     supabase functions deploy $f --no-verify-jwt --project-ref ffoiltrarbdbibmymlqm
   done
   ```
4. Put the same `CRON_SECRET` into `supabase/snippets/schedule-storage-watch.sql` and run it in the SQL editor.
5. Send the first storage email now instead of waiting for the morning:
   ```bash
   curl -X POST https://ffoiltrarbdbibmymlqm.supabase.co/functions/v1/storage-watch -H "x-cron-secret: $CRON_SECRET"
   ```

## Build for TestFlight

The microphone is native code, so this is a new build (1.1.0), not an over-the-air update. From `apps/mobile`, on a clean checkout:

```bash
pnpm install
pnpm eas build -p ios --profile production
pnpm eas submit -p ios --profile production --latest
```

Wait until App Store Connect shows the build as ready, then from the repo root, with its real number. `--no-external` keeps it to internal testers, so Apple review is not involved:

```bash
node --env-file=.env.local scripts/asc-distribute.mjs <build number> --no-external --whatsnew "Record yourself reading the First Talk"
```

## Phone test, before Julius gets it

None of this could be checked in the workspace that built it: it needs an iPhone.

1. Play a talk. While it plays, open Narrate and record two paragraphs. The talk should pause.
2. Play the takes back. They should come from the loudspeaker.
3. Leave and press Listen. Loudspeaker again, with lock-screen controls.
4. Record while pressing play on headphones. Recording should carry on.
5. With AirPods connected, record a paragraph. It should use the phone's own microphone and not sound like a phone call.
6. Call the phone mid-paragraph. Recording should stop and keep the finished paragraphs.
7. Lock the phone mid-paragraph. The same.
8. Read past a section heading. Listen for clipped words at the start of the next section.
9. Read two paragraphs, press **Go back** twice, and read on. Do the same just after a section heading, and just after Stop and Carry on reading. The list should show two takes, with the newest chosen.
10. Send a complete reading. Check both emails and the links.
