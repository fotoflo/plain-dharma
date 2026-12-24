# Narrators: readers record the talks

*Decided 25 Dec 2026. Planned, nothing built. Applies to `apps/mobile`.*

Anyone can read a talk aloud in the app and send it in. Alex listens and approves. Until he does, everyone hears Theo Silk. The long-term goal is a human-read edition on Audible. The first narrator is Julius, Alex's stepfather.

## 1. Decisions (25 Dec 2026, Alex's words)

1. **Destination.** "This will eventually go to Audible."
2. **Who.** "My stepfather, Julius, will be the first narrator. Anyone can narrate." And: "We should have a release ready for Julius."
3. **Real voices.** "People read it aloud. No AI voice cloning."
4. **Unit.** "One talk counts as finished. Starting with the Buddha's first talk, not with loving kindness."
5. **Recording.** "We should let them record continuously, but store the files as takes and let them retake any paragraph."
6. **Approval.** "We don't automatically replace the audio in the app. That requires me to listen and approve. So everything falls back to Theo Silk. Unless approved."
7. **Account.** "Recording can work without an account."
8. **Contact.** "We need to collect their contact information so that we can communicate with them."
9. **Notice.** "Slack ... or you can email me. Just notify me someone's narrated something new."
10. **Languages.** "You can record English and Chinese."
11. **Storage.** Supabase. Cloudflare R2 "can wait". See [storage-alert.md](./storage-alert.md).

### How 7 and 8 fit together

Recording and listening back need nothing. Name and email are asked for once, on the Send screen. Someone who only wants to hear themselves gives us nothing.

## 2. Why

1. ACX, which feeds Audible, requires a human narrator unless it has authorized otherwise, and bars unauthorized text-to-speech. Source: https://help.acx.com/s/article/acx-audio-submission-requirements (stored, undated copy, read 25 Dec 2026).
2. Alex says the Audible listing is down and the Spotify one is live. The reason for the takedown was not confirmed.
3. `docs/publishing/ACX_PUBLISHING.md` says ACX has accepted disclosed AI narration since 18 Sep 2026 and flags that as uncited. The page above contradicts it. Correct that file before anyone submits again.

## 3. The narrator's path

1. Open a talk, tap Listen, tap **Narrate this talk**.
2. **Sound check.** Five seconds of silence, then one spoken line. Warn when the room is loud, the voice is too quiet or clipping, or a Bluetooth mic is in use.
3. **Record.** 3-2-1, then the text with the current paragraph highlighted. The reader taps anywhere to move on, and recording does not stop.
4. **Stumble.** Tap **Again** to restart the current paragraph, still rolling.
5. **Review.** Every paragraph is a row: play, retake, pick a take. **Play through** plays the chosen takes in order.
6. **Send.** Name, email, how to be credited, optional phone or WhatsApp, the release (section 6), then upload.
7. They get a receipt by email. Later they hear that it is approved, or which paragraphs to redo.

Progress is saved throughout. Closing the app loses at most the section being recorded.

## 4. Recording design

### What we take from DeckCP

Read in the `deckcp` repo: `docs/architecture/deck-narration.md`, and `useTakeRecorder.ts`, `useSequenceDrafts.ts`, `SequenceReview.tsx`, `useMicLevel.ts` under `src/app/decks/components/Editor/narration/`.

1. Countdown, then continuous recording while the reader moves forward.
2. Review before saving, choosing the new take or the old one per item.
3. Play through using the chosen mix.
4. Uploads outlive the recording screen and can be retried.
5. A live mic level before recording starts.

### What we do differently

1. DeckCP starts a second recorder on the same stream at each slide, before the first has flushed, so no words are lost. That is a browser feature. `expo-audio` was not tested for overlapping recorders, so we do not depend on it.
2. Instead, one file per **section**, with a time mark at each paragraph. The file changes at a section break, where the reader pauses anyway.
3. A take is `{ fileId, paragraphId, startMs, endMs }`. A retake is a short new file with one mark. Playback seeks within the file. Exact cuts happen later in ffmpeg, at the nearest silence.
4. Short files also limit the damage from a crash, because an unfinished `.m4a` may not open.

### Paragraphs

1. New shared module: `packages/content/narration.ts`. It turns a talk into sections and paragraphs, in the same order as the audio manifest: title, preface (First Talk only), opening, the headed sections, drop.
2. The First Talk body has 29 blocks and about 720 words, four of the blocks being headings. Title, preface and drop are added to that. The longest block is 64 words, so no single retake is long.
3. Preface and drop come from `packages/content/drops.ts`, not from the `.mdx`.
4. Each paragraph stores a hash of its text. If the text changes later, that paragraph is marked "text changed" and is not silently used.
5. **Existing bug to fix first.** `slugifyHeading` in `apps/mobile/src/content/markdown.ts` returns an empty string for Chinese headings, while the zh manifests use ids such as `四个真相`. Confirmed by running the function's logic. Chinese recordings need matching ids. It probably also breaks scroll-to-section in Chinese today; that was not tested.

### Format

1. Mono, 44.1 kHz. iPhone: Apple Lossless. Android: AAC at 256 kbit/s, because `expo-audio` lists no lossless option there. Source: https://docs.expo.dev/versions/v56.0.0/sdk/audio.md
2. Audible delivery is 192 kbit/s MP3 made from these files, per `docs/publishing/ACX_PUBLISHING.md`.
3. Save to the app's document directory. The default is the cache, which the phone may clear.

### Main technical risk

An older Expo report describes `react-native-track-player` stuck in the phone earpiece after a recording. Source: https://github.com/expo/expo/issues/20943. It concerns the older library, not `expo-audio`. Test on a real phone before building screens: play Theo Silk, record, play Theo Silk again, then check the speaker, lock screen and Bluetooth.

## 5. Sending, storing, telling Alex

1. A private Supabase bucket, `narrations`. Never the public `assets` bucket.
2. Tables: `narrators` (contact, credit name), `narrations` (talk, locale, status, release version, app version) and `narration_takes` (file, paragraph, marks, text hash, chosen). Row-level security on, with no public policies.
3. Edge Function `narration-submit` checks the details, writes the rows and returns signed upload URLs, valid for two hours. Source: https://supabase.com/docs/guides/storage/uploads/faq. No sign-in is needed, and `AuthContext.tsx` stays untouched.
4. Edge Function `narration-complete` confirms every file arrived, then marks the talk **sent** and notifies.
5. **Notice: email first.** Resend already works in this repo (`src/app/api/contact/route.ts`), and no Slack webhook was found in it. The email has the name, talk, language, length and private listening links. If `SLACK_WEBHOOK_URL` is set, the same notice also goes to Slack.
6. One notice per talk sent, not one per paragraph.
7. Only files containing a chosen take are uploaded. Unused files stay on the phone. *(Our addition, to save space.)*
8. Limits, because the endpoint is open: 50 MB per file, a cap per email per day, and no new submissions once storage passes 950 MB. The recording stays on the phone and the app says to try later. *(Our addition.)*

### Space

1. The live First Talk is 492 seconds at the slowed pace, so about 7 minutes at natural speed.
2. Estimated, not measured: about 22 MB for one clean Apple Lossless read, 45 MB with retakes. All six English talks, clean: about 125 MB.
3. Tracked files already use 501 MB, so the 900 MB alert would come after roughly 8 First Talks, sooner if the private archive bucket is large. That is enough for Julius, not for a public launch.

## 6. Release and privacy

1. The site is CC0, and `/contribute` tells helpers that nothing given will be owned. **Assumption: recordings are released as CC0 too**, which also allows selling them on Audible.
2. **Honest version, our adjustment.** CC0 lets anyone reuse a recording, including to clone the voice, and it cannot be taken back. We do no cloning, but we cannot stop others. The Send screen says so in plain words above the button.
3. The release also covers: this is my own voice, I am 18 or older, you may contact me about it, and you may edit, publish and sell it.
4. A narrator can withdraw any time before approval, and we delete the files. After publication we can remove our copy, not other people's.
5. Store the release text version and time with each submission. ACX may ask for proof of rights.
6. Update the privacy text in `packages/content/strings.ts` and the store privacy labels: name, email, optional phone, voice recordings.
7. Apple 2.5.14 requires consent and a clear sign while recording. Apple 1.2 asks apps with user content for filtering, reporting, blocking and published contact details. Approval before anything is public covers filtering; add a **Report this recording** link and explain the flow in `docs/app-store/review-notes.md`. How Apple will read this is not certain. Source: https://developer.apple.com/app-store/review/guidelines/

## 7. Approval and playback

1. Alex approves a **whole talk**, never single sections, so a talk does not switch voices halfway.
2. He can approve, decline, or mark paragraphs to redo with a note. The narrator gets an email.
3. For Julius: listen from the email links, then run a script. An in-app review screen comes next.
4. The publish script cuts at the marks, joins, masters, and writes to `audio/{locale}/{slug}/voices/{narratorId}/` with its own manifest, in the shape defined in `packages/content/audio.ts`. Section ids stay the same, so scroll sync works.
5. **Mastering needs its own settings.** `scripts/lib/master.ts` was tuned by ear for Theo Silk: it cuts his bass heavily and does no noise reduction. Reuse its loudness targets, not its tone.
6. No time-stretching of real voices. The pace switch already hides itself when there is no fast version.
7. **Assumption:** an approved reading becomes the default voice for that talk, and Theo Silk stays selectable. With several approved readings, the listener picks.
8. Older app versions keep playing Theo Silk, because the existing manifests do not change.

## 8. The release for Julius

1. Contains: sound check, recording, retakes, review and Send, for the First Talk in English.
2. The microphone is new native code, so this needs a new build and a new version number. It cannot go out as an over-the-air update (`docs/architecture/mobile.md`, "Gotchas").
3. iPhone: TestFlight. Outside testers need Apple's beta review. Android: the Play internal track, or a direct install.
4. The public release follows once Julius has finished a talk without help.

## 9. Audible

1. One narrator for the whole book: all six talks plus opening credits, preface and closing.
2. The credits and "How This Book Was Made" (`src/content/en_tts/`) describe an AI voice. A human edition needs new text for both.
3. Technical limits are in `docs/publishing/ACX_PUBLISHING.md`: RMS −23 to −18 dB, peaks under −3 dB, noise floor under −60 dB. A phone in an ordinary room may miss the noise floor. Measure Julius's first file before he records the rest.

## 10. Measured by

1. Main metric: **talks sent**.
2. Funnel: narrate tapped, sound check passed, first paragraph, talk finished, sent, approved. Add to `apps/mobile/src/lib/analytics.ts`.
3. Also: retakes per talk, and which paragraph people quit on.

## 11. Build order

1. Storage alert.
2. Phone test of recording beside the player. **Stop and rethink if this fails.**
3. Recorder with takes and retakes, First Talk, on the phone only.
4. Send, release, upload, email.
5. Build for Julius.
6. Publish script and narrator voice in the player.
7. In-app review for Alex, with redo requests.
8. All six talks, and Chinese.
9. Public store release.
10. Audible edition.

## 12. Open

1. Julius's phone: iPhone or Android.
2. CC0 for recordings (section 6): assumed, not confirmed.
3. Approved reading becomes the default voice (section 7): assumed, not confirmed.
4. Which Supabase plan the project is on.

## 13. Not verified

1. Nothing was run on a phone, built or type-checked.
2. File sizes are estimates.
3. The Audible and Spotify listing states are from Alex and were not checked.
