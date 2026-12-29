# Mobile app (React Native / Expo) — Plain Dharma

*Last updated: 2026-06-08*

A React Native port of the reading site, sharing the sutta content with the web
via a pnpm-monorepo workspace. Expo SDK 56 (React 19.2.3 / RN 0.85.3, New
Architecture), file-based routing with `expo-router`.

## Monorepo layout

The repo is a pnpm workspace (`pnpm-workspace.yaml`):

```
plain-dharma/
├── src/ …                 ← the Next.js web app (still at the repo root)
├── apps/mobile/           ← the Expo app
├── packages/content/      ← shared, platform-agnostic sutta content
└── pnpm-workspace.yaml    ← packages: [apps/*, packages/*]; nodeLinker: hoisted
```

- **`nodeLinker: hoisted` is required.** React Native libraries break under pnpm's
  default isolated install (Metro/native autolinking can't resolve symlinked
  deps). It is workspace-wide — pnpm has no per-package linker — so the web also
  installs hoisted. See https://docs.expo.dev/guides/monorepos/.
- The web app has **not** been physically moved to `apps/web/` yet; that
  restructure is deferred. `next build`/dev only compile the Next app graph, so
  `apps/mobile` doesn't affect the web build, but root-level `pnpm lint`/`tsc`
  now also traverse `apps/mobile` (scope/ignore as needed), and Vercel installs
  the whole workspace (heavier install).
- **A hoisted tree means shared version pins.** Because every workspace package
  installs into one `node_modules`, bumping `react`, `typescript` or
  `@types/react` at the root also moves what `apps/mobile` resolves. Root pins
  React 19.2.4 / TS `^5`; `apps/mobile` pins React 19.2.3 / TS `~6.0.3` for Expo
  SDK 56 + RN 0.85. Next.js's React peer range is only `^19.0.0`, so a Next
  upgrade never *requires* a React bump — and bumping root React just to satisfy
  a new Next release would drag the mobile app off Expo's tested version. Drive
  React/TS bumps from the Expo side (`expo install --fix`), not from the web
  side.

## `packages/content` — shared source of truth

Platform-agnostic TypeScript + the canonical `.mdx`, consumed by bundler
transpilation (no build step). Exports (`package.json` `exports` map):

| Export | Contents |
|---|---|
| `.` (`index.ts`) | `SUTTAS`, locales, `SUTTA_BASE`/`SUTTA_DISPLAY`, `getMeta`/`getNeighbors`/`getSuttasInOrder`/`isSuttaSlug`/`getAvailableLocales` |
| `./strings`, `./drops`, `./canonical-links`, `./glossary` | UI strings, editorial drops/preface/closing, Pali refs, glossary |
| `./audio` | `AudioSection`/`AudioManifest` types, `combineManifests` (pure /read stitch), `getAudioFileUrl` |
| `./en/*`, `./zh/*` | the canonical sutta `.mdx` |

What stays **web-only** (not shared, lives in `src/content`): the MDX
`LOADERS`/`loadSutta` (bundler-specific `import('*.mdx')`), the `fs`-based audio
manifest readers, and `illustrations.ts` (`fs.statSync`). As of 2026-05-29 the
content is **deduplicated** — `packages/content` is the single canonical copy
(no more parallel trees to keep in sync). The web's `src/content/index.ts` and
`audio.ts` are thin shims that `export *` from this package and add only those
web-specific pieces; the web app depends on `@plain-dharma/content`
(`workspace:*`) and Next compiles its `.mdx` via `transpilePackages`.

## Content rendering on mobile

The `.mdx` files are plain Markdown (no JSX). `babel-plugin-inline-import`
(see `apps/mobile/babel.config.js`) inlines each `.mdx` as a **raw string** at
build time; `apps/mobile/src/content/markdown.ts` imports them all (six talks in
two languages, plus the English "More suttas") via
**relative paths** (inline-import only resolves relative specifiers, not package
exports), strips the YAML frontmatter, and exposes `getSuttaMarkdown(locale,
slug)`. `MarkdownRenderer` renders it with `react-native-markdown-display`,
styled from the theme tokens + reading prefs (mirrors `.prose-dharma`).

### More suttas in the app

The reader (`[slug].tsx`) opens any `TalkSlug` (`packages/content/talk.ts`): the six
core talks or a "More sutta". The extra ones have no Chinese, audio, illustration
or source alignment, so on those pages:

- There is no Listen or Narrate row, and the page doesn't follow audio from another talk.
- `<EnglishOnly>` makes everything inside read as English when the app is in
  Chinese: the right font, no script conversion, and notes saved as `en`.
- Tapping a paragraph shows nothing; `MoreSuttaFooter` has the whole Pāli text,
  folded away, and links to other translations.
- Shared links use `talkWebPath`, because on the website these talks live under
  `/path/<step>/` or `/more-suttas/`. The link opens the talk, but the website
  doesn't jump to the shared passage there: its margin notes only cover the six.

`SUTTAS` still drives audio, downloads, `/read` and narration, so those are
unchanged. Home lists the extra talks under the six (English copy, as on the website).

## Screens

- **One "•••" menu for every talk and sutta** (`components/TalkMenu.tsx`): its name, Ask about
  this talk, Listen, Narrate this talk, Share this talk, My notes, then the text settings
  (`TextSettings.tsx`). It works out its rows from the slug or uid, so every page shows the
  same ones. Listen is missing where there is no audio (all but the six), My notes on Bhikkhu
  Sujato's suttas (they can't take notes yet), and Narrate on the four that are too long to
  send (`narration.md`). On the Read tab it is for the talk on screen. Nothing floats over the
  text. The AI preview's draft reader has its own menu.
- **Ask about this talk** is also a button right after the text (`components/AskTalk.tsx`).
- **Sheets** (`components/Sheet.tsx`): every menu and the player use `Sheet` +
  `useSheet()`. iOS can't present a second modal while the first is closing, so
  anything that opens the share sheet, an alert or another sheet goes through
  `sheet.closeThen(...)`.
- **Carry on** (`lib/place.ts`): the last section read or heard, one for the whole
  app. The reader saves it on scroll and the audio saves it on every new section.
  Home links to `/<slug>?at=<section>`. Hearing all six clears it.
- **Read counts** (`lib/reads.ts`, `lib/useReadCounter.ts`): kept on the phone. A
  reading counts when the reader scrolls to the end by hand and has had the page open
  for at least a third of a normal reading time. Following the audio doesn't count.
  Carrying on part-way is the same reading; going back to the top starts another.
- **Topics** (`packages/content/topics.ts`, shared with the website): one category and a few tags per talk, from
  `packages/content/sutta-tags.json`. `scripts/draft-suttas.ts tag` (on
  `feat/draft-suttas`) writes that file, so change the lists there. A new tag needs its
  Chinese name in `topics.ts`. `/topic/<name>` lists the talks; a category and a tag can
  differ only by a capital ("Meditation", "meditation").
- **Daily reading** (`packages/content/readings.ts`, shared with the website): one whole talk a day, the same for everyone, by
  calendar date. It goes round `SUTTAS` and then `MORE_SUTTAS`, so a new talk joins as soon as
  it is published (that shifts the order once). Chinese readers get the six core talks. The
  card and the notification show the talk's title and teaser, never a passage, so they make
  sense alone. Opened that way (`?daily=1`), the talk has the reminder setting at its end.
- **Daily reminder** (`lib/reminder.ts`, `components/ReminderSheet.tsx`): local
  notifications, no account or server. iOS keeps 64 pending per app, so the next 60 days
  are scheduled and topped up each time the app opens. Permission is asked for only by
  the button in the sheet. The app also has Apple's push permission (`aps-environment`,
  from build 28), for notifications sent from a server. Nothing sends any yet, and the app
  doesn't ask Apple for a push token.
  `expo-notifications` is pinned to 56.0.15, the version that shares our
  `expo-constants`; later ones install a second copy. Raise it with the next Expo update.
- **Tabs:** Home, Read, Listen, Ask, More. Listen is the player's contents list as a page
  (`components/player/Playlist.tsx` draws both).

### AI preview (hidden)

`src/ai-preview/` has the screens for sutta search, AI drafts beside the Pāli,
funding a human review, and everything for Ask. `flag.ts` needs both a
dev build and `EXPO_PUBLIC_AI_PREVIEW=1`, so no store, TestFlight or OTA build can show them,
except Ask, which is for everyone (below):

```bash
cd apps/mobile && EXPO_PUBLIC_AI_PREVIEW=1 npx expo start --dev-client --clear
```

- **The Ask tab is live** (`ask.ts`): it calls the `ask` function on Supabase, so it needs
  `EXPO_PUBLIC_SUPABASE_URL` too. Without that, or until the function has its key, it
  says "Ask isn't ready yet". It sends the question, the conversation so far and a random id kept in `pd-ask-reader`,
  used only for the daily limit. No analytics id goes with it.
- **Everyone sees the Ask tab**, and Puku answers. The function decides whether readers get
  answers (`ASK_OPEN`, `docs/architecture/ask.md`), so open that before an update ships the tab.
- **The owner can pick Claude** on their own Mac (`EngineSwitch.tsx`, kept in `pd-ask-engine`), and
  only then does the sign-in go with the question. `useIsOwner.ts` compares the user id with
  `EXPO_PUBLIC_ASK_USER`, which isn't in the repo or in EAS. Set it in the shell for every
  `eas update`, or the switch goes away. A cloud `eas build` doesn't see it, so follow each with an update. It must be the same id as the function's
  `ASK_RELAY_USER` secret, which is what really decides.
- **Quotes never leave the app.** Our own talks open on their page. Any other sutta opens in `app/sutta/[uid].tsx`,
  which gets the text from the `sutta` function and needs a connection the first time.
- **Ask about this talk** (`AskSheet.tsx`) sends the slug or uid as `about`, and the answer comes from
  that sutta only. A quote from it is shown on the page behind the sheet.
- **Ask about a passage** is the same sheet, from Ask on the bar over selected text, and it searches all the
  suttas. The function takes one question of up to 500 characters, so the reader's question goes first, then the
  talk's name and the passage, cut short if it doesn't fit.
- When no answer comes, the app always adds where to get help, for someone in danger. The function
  also answers with that alone when the question sounds like it (`_shared/help.ts`).
- A reply without an answer is shown whole with nothing under it, because it may be
  telling someone in danger to get help.
- `findPassage.ts` finds a quote on the talk's page by its letters only.
- **Everything else is sample data.** No money moves.

With it on, the Read tab is the search. Without it, it is all six talks on one page.
Real drafts come from `feat/draft-suttas`. Apple requires in-app purchase for
tips (App Review 3.1.1), so check that before connecting payments on iOS.

## Theme + reading prefs

- `src/theme/tokens.ts` — ports `globals.css`: `PALETTE` (light/dark),
  `READING_SCALE` (sm .9 / md 1 / lg 1.15 / xl 1.35), mode-aware `CONTRAST_INK`
  + `CONTRAST_BG` (contrast recolors ink AND background — light-high → white,
  dark low/high → flat black), and `FONTS` (Garamond Libre + Atkinson
  Hyperlegible).
- `ThemeContext` — light/dark/system, persisted to AsyncStorage (`theme`) +
  system `useColorScheme`.
- `ReadingPrefsContext` — size/contrast/font, persisted to the web's
  `pd-reading-*` keys.
- Fonts loaded in `app/_layout.tsx` via `expo-font`: Garamond Libre OTFs (reused
  from the web) + Atkinson Hyperlegible (`@expo-google-fonts`, accessible toggle).
- `TextSettings` — size / contrast / font / theme (and 简/繁 in Chinese), in the "•••" menu.

## Internationalization: locale + script

Two independent preferences control content language and Han character form:

- **Locale** (`en` / `zh`) — language of the sutta + UI. Persisted to AsyncStorage; default is English.
- **Script** (`hans` / `hant`, only meaningful for zh) — character form. When set to `hant` (Traditional / 繁體), the app converts Simplified canonical text at render time using OpenCC's `s2tw` dictionary.

| File | Role |
|---|---|
| `src/i18n/LocaleContext.tsx` | Persisted app-wide locale + script; `useLocale()` / `useZhConvert()` hooks |
| `src/i18n/zhScript.ts` | Lazy OpenCC converters (dictionary parsed on first use); `toDisplayScript` / `toCanonicalScript` |
| `src/i18n/strings.ts` | `useStrings()` hook; deep-converts the UI string table to Traditional when script=hant |
| `src/theme/tokens.ts` | `readerFonts(font, locale)` — zh uses native CJK face (iOS "Songti SC") so the Aa resize works |

**Key invariant:** All canonical content (suttas, strings, audio manifests) is authored in Simplified and stored once. Traditional is a *display toggle*, not a storage choice — margin-note selections are converted back to Simplified before being stored in Supabase, keeping sync cross-device and cross-platform. The conversion is optional and costs nothing when not enabled (~1.1 MB OpenCC dict loaded lazily on first toggle).

See `docs/architecture/i18n-script-conversion.md` for the full deep-dive.

## Audio (`src/audio/`) — `react-native-track-player`

Requires a **custom dev build** (native module; not Expo Go). The custom entry
`apps/mobile/index.js` registers the playback service; `app.json` declares
background-audio (`UIBackgroundModes: ["audio"]`, Android foreground-service
perms).

| File | Role |
|---|---|
| `manifest.ts` | Manifest types + fetching; `bundledSuttaSections` (app-built snapshot, synchronous); `fetchManifestFromCdn` (live CDN copy, timestamped to bust edge cache); `manifestToSections` derives slow/fast URLs |
| `service.ts` | Playback service — OS remote controls (lock screen, headphones) |
| `setup.ts` | Idempotent `setupPlayer` + capabilities |
| `AudioProvider.tsx` | Queue state for the one playlist of all six talks; `playFrom(locale, slug, section?)` loads it if needed and starts there; `current` is what is playing, null once all six are done; fraction-preserving slow↔fast pace switch; **queue rebuild on source URL change** (triggers when online→offline, e.g., after download) |
| `downloads.ts` | **Stale-while-revalidate (SWR):** `resolveSuttaSections` returns bundled/local manifest instantly; if online, background-fetches fresh CDN copy and hands it to `onRevalidated` callback (if provided). Offline or flaky network keeps the stale copy. Offline: per-language bulk download to `Paths.document`; `isLocaleDownloaded()` checks disk (manifest.json exists for each sutta), not AsyncStorage |
| `DownloadsProvider.tsx` | Offline download state + progress |
| `recording-session.ts` | Hands the iOS audio session to the recorder and back. Anything that opens the mic must go through it. See [narration.md](./narration.md) |

The UI is in `components/player/`. `PlayerProvider` renders one sheet for the whole
app with three views: the player, the contents (the open talk expands itself; also
has the offline download) and the end screen, which opens when the queue runs out.
`PlayerBar` is the strip at the foot of a talk and above the tabs. `useProgress` is
read only in the player's scrubber, so screens don't re-render while audio plays.

**Lock-screen artwork:** `toTracks()` in `AudioProvider.tsx` attaches the bundled app icon (`assets/images/icon.png`) as lock-screen / Now Playing artwork on every track. The icon is resolved to a URI string via `Image.resolveAssetSource()` to render offline — a local `require()` (not a remote URL) ensures downloaded audio shows artwork without a network round-trip.

### Offline download: detection and playback

**Detection** (`src/audio/downloads.ts` `isLocaleDownloaded()`) is **file/disk-based**:
- Checks whether each sutta's `manifest.json` exists on disk under `Paths.document/{locale}/`.
- Does **not** rely on an AsyncStorage flag (which didn't persist reliably).
- `downloadLocale` / `removeLocale` no longer touch AsyncStorage — they only manage files.
- This is the source of truth for "is this locale ready to play offline?"

**Manifest revalidation** (`src/audio/downloads.ts` `resolveSuttaSections`):
- **Stale-while-revalidate (SWR):** if a manifest is bundled or on disk, return it *immediately* for fast play startup.
- If online, background-fetch the live CDN copy (cache-busted with a timestamp to bypass edge caches).
- If the fetch succeeds *and* the sections have the same shape (same `file` names, different titles/durations), update the persisted manifest and call `onRevalidated` with the fresh sections.
- If offline or fetch fails, keep the stale copy — playback continues uninterrupted.
- This allows chapter labels to be updated post-release without requiring an app rebuild or re-download.

**Playback** (`src/audio/AudioProvider.tsx`):
- `loadKey` now **always re-resolves sections and rebuilds the track-player queue** when the resolved source URL changes (e.g., a streaming queue becomes local `file://` URLs after download).
- Previously skipped rebuild on slug-only dedup, so downloaded audio didn't play offline.
- Now detects the URL change and queues the local files.

**UI entry points:**
- `DownloadControl` in `AudioPanel` (the "Listen" pill): shows "Download for offline" when locale is not downloaded, hidden once it is.
- `OfflineDownload.tsx` on the More screen: simplified label "Download for offline", per-language selector + progress bar.

### Audio → page scroll sync

`src/app/[slug].tsx` renders the sutta body as per-section `<View>`s:
- `splitSections` in `src/content/markdown.ts` splits markdown on `## ` headings into id'd sections.
- Each section's Y position is recorded via `onLayout`.
- When audio advances to a new section, `ScrollView` scrolls to that section's Y.
- Keeps the visual flow synchronized with audio playback.

## Custom Tab Bar (scroll-aware + contrast-synced)

The bottom tab bar is a **custom React component** (`AnimatedTabBar` from `src/navigation/TabBar.tsx`), not the default expo-router bar. This enables two features:

1. **Scroll-aware visibility:** the bar slides down-offscreen when the user scrolls down (reading), and slides back up on scroll-up or at page top. `useTabBarScroll` feeds a scroll listener from each scene.
2. **Contrast-aware tinting:** when the user adjusts the "CONTRAST" reading control (low/med/high), the bar's background tints to match the reading page's `CONTRAST_BG[theme][contrast]`. On non-reading tabs (home, more), it stays on the plain theme background.

**Implementation:**
- `TabBarVisibilityProvider` wraps the app (`app/_layout.tsx`), exposing `useTabBarScroll()` and `useTabBarInset()` hooks.
- `AnimatedTabBar` (the custom bar component) is passed to `Tabs` via the `tabBar` prop — it derives its type from React Navigation's internal generics (`Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0]`).
- `useTabBarScroll()` is called inside ScrollViews (e.g., `read.tsx`, `more.tsx`, `index.tsx`).
- `useTabBarInset()` returns the bottom padding a scene needs so its content doesn't hide under the floating bar.
- The bar is absolutely positioned and transforms `translateY` smoothly on scroll threshold changes.

## Routing (`src/app/`, expo-router)

```
app/
├── _layout.tsx         ← providers (Theme, ReadingPrefs, Audio, AudioPanel, Downloads) + fonts + Stack
├── (tabs)/             ← bottom-tab navigator (custom AnimatedTabBar: scroll-aware + contrast-tinted)
│   ├── _layout.tsx     ← Tabs: Home / Read / More
│   ├── index.tsx       ← home (hero + six-teachings list)
│   ├── read.tsx        ← combined /read (all six + combined audio); opens FloatingAudioPlayer
│   └── more.tsx        ← settings, account, support, about+glossary links (iOS Settings-style menu)
├── [slug].tsx          ← single talk (core six or a More sutta), full-screen above the tab bar
├── more-suttas.tsx     ← the Eightfold Path and other extra talks; linked from the home list
├── sutta/[uid].tsx     ← a sutta we haven't published, in Sujato's translation; Ask's quotes open it
├── narrate/[slug].tsx  ← record your own reading (narration.md)
├── download/           ← book download → donate → Stripe flow (native)
│   ├── index.tsx       ← edition picker (EPUB / PDF / M4B), mirrors web /download
│   ├── donate.tsx      ← pay-what-you-want; opens web Stripe; offline-listen entry point
│   └── thank-you.tsx   ← auto-delivers the file via the OS share sheet
├── account.tsx         ← sign-in (magic-link) + account settings + delete account
├── donate.tsx          ← direct support link to /download/donate?ref=donate
├── contribute.tsx      ← contact / discuss on Reddit
├── newsletter.tsx      ← email signup (mirrors web /subscribe)
├── about.tsx           ← root-level, pushed
└── glossary.tsx        ← root-level, pushed
```

## Audio panel state lifting (AudioPanelContext)

The floating audio player's "open/closed" state lives in `AudioPanelContext` 
(`src/audio/AudioPanelContext.tsx`), mounted at the app root (in `app/_layout.tsx`), 
above the tab navigator. This allows **any screen to open the listen panel and have 
it stay open when navigating back to the Read tab**.

**Why it's needed:**
- The listen modal ("Download for offline") taps to `/download/donate?ref=listen`, a 
  route outside the (tabs) navigator.
- After the donate flow completes (paid or free), it bounces back to `/read`.
- Without a shared parent context, the listen panel would unmount during navigation 
  and the user would land on a closed panel.

**Flow:**
1. Listen modal taps → `/download/donate?ref=listen` + `setAudioOpen(false)` (hide 
   the panel temporarily during checkout).
2. Stripe success/free-download → `startOfflineListen()` calls `download(locale)` 
   (kick off audio cache in DownloadsProvider) + `setAudioOpen(true)`.
3. `router.replace('/read')` navigates back.
4. Read tab mounts with `audioOpen=true` — FloatingAudioPanel sees the context 
   value and opens itself.

Hooks: `useAudioPanel()` returns `{ audioOpen, setAudioOpen }`. Mounted once at 
app root in `app/_layout.tsx`.

## Book download & offline-listen donation flow

Mirrors the web `/download` → `/download/donate` → Stripe → `/download/thank-you`
flow with native screens (`app/download/`). Two distinct entry points:

**File purchase** (the traditional book download → share to Files):
1. `app/download/index.tsx` — edition picker (EPUB / PDF / M4B).
2. `download?to=donate` → `donate.tsx` (pay-what-you-want Stripe Checkout).
3. Success → `thank-you.tsx` (auto-share via iOS share sheet).

**Offline listening** (new in 2026-06) — from the listen modal:
1. `FloatingAudioPanel` "Download for offline" button → `/download/donate?file=m4b&ref=listen`.
2. `donate.tsx` reads `ref=listen` and shows a two-choice UI:
   - **"Support Plain Dharma"** → Stripe Checkout (optional donation).
   - **"Download for free"** → skip payment (no fundraising friction).
3. On success (paid or free), `startOfflineListen()`:
   - Calls `download(locale)` to cache audio in `DownloadsProvider`.
   - Calls `setAudioOpen(true)` to open the listen panel.
   - Returns to `/read` where the panel is already open.

Donations are **optional** — the file/offline audio is always freely available.
Payment happens on **web Stripe Checkout**, never in-app (App Store policy 
compliance for nonprofits).

**Stripe round trip:**
1. `donate.tsx` POSTs `{ amount, file, platform: "mobile" }` to 
   `plaindharma.com/api/checkout`.
2. `WebBrowser.openBrowserAsync` opens Stripe (no auth-session consent).
3. Stripe redirects success/cancel to `plaindharma.com/download/return?to=thankyou|cancel`.
4. A **Universal Link / App Link** hands the URL back to the app.
5. `donate.tsx`'s `Linking` listener reads `to=` and either:
   - Calls `startOfflineListen()` if `fromListen=true` (offline audio path).
   - Routes to `thank-you.tsx` if file purchase (auto-share).

**Universal / App Link config:**
- `app.json`: `ios.associatedDomains: ["applinks:plaindharma.com"]`;
  `android.intentFilters` (`autoVerify`, host `plaindharma.com`, pathPrefix
  `/download/return`).
- Web hosts the verification files, **scoped to `/download/return*`** so the rest of
  the reading site still opens in a browser:
  - `public/.well-known/apple-app-site-association` — `appID`
    `H78XB55WG8.com.plaindharma.app` (same Apple Developer team as flexbike); served
    as `application/json` via `next.config.ts` `headers()`.
  - `public/.well-known/assetlinks.json` — package `com.plaindharma.app`;
    **`sha256_cert_fingerprints` is still a placeholder** (fill from the EAS Android
    keystore / Play app-signing SHA-256).
- **Reliable here because** `/download/return` is only ever hit from the app's own
  flow (web donations use `/download/thank-you`), so the app is always installed
  when the link fires.

**Operational order:** deploy the web changes first (the AASA must be live for iOS
to verify) → rebuild under `com.plaindharma.app` (native config change) → test on a
real device (simulators don't verify universal links).
`applinks:plaindharma.com?mode=developer` bypasses Apple's CDN cache during dev.

## Assets & backend

Mobile owns no audio/illustration/download files — it streams them from the
deployed `plaindharma.com`:

- Audio mp3s + manifests and illustration PNGs (`expo-image`) hit the live site.
  Book files are fetched to the cache and handed to the OS share sheet
  (`deliverBookFile` — `expo-file-system` + `expo-sharing`).
- Newsletter → `POST plaindharma.com/api/subscribe`. The general "Support" donate
  button → `expo-web-browser` to `/download/donate`. The **book-download** donate
  flow is native — see "Book download & donation flow" below.
- **Implication:** fast-mode audio, the contribute/contact routes, and any new
  content must be **deployed to production** before they work on mobile.

## App identity & icon

Configured in `apps/mobile/app.json`:

- **Name** "Plain Dharma" (home-screen label / `CFBundleDisplayName`), **slug**
  `plain-dharma`, **owner** `fotoflo`.
- **Bundle id / Android package**: `com.plaindharma.app`.
- **EAS project**: `@fotoflo/plain-dharma` (`extra.eas.projectId`). Non-interactive
  `eas` runs authenticate with the `plain-dharma` robot token — `EXPO_TOKEN`
  in the **repo-root** `.env.local` (sourced by the `eas` wrapper script).
- **Icon**: the web's saffron watercolor sun disc (`public/logo/mark.png`) centered
  on the `#F5EFE0` paper background, rendered to PNGs with ImageMagick (no AI).
  Variants in `assets/images/`:
  - `icon.png` (1024², flattened) — iOS (`ios.icon`) + top-level `icon` (Android
    legacy + web favicon source).
  - `android-icon-foreground.png` (disc on transparent, inside the adaptive safe
    zone) + `-background.png` (solid paper) + `-monochrome.png` (disc silhouette);
    `adaptiveIcon.backgroundColor` `#F5EFE0`.
  - `splash-icon.png` (transparent disc) + `favicon.png`; splash `backgroundColor`
    `#F5EFE0`. The old Expo `expo.icon` template bundle was removed.
- Because `ios/` is gitignored (CNG), EAS reprebuilds the icon + identity from
  `app.json` on its servers — there is no committed native copy to keep in sync.

## Build / run

Native modules (track-player, async-storage, file-system) mean **Expo Go won't
work** — use a dev build:

```
cd apps/mobile
npx expo run:ios        # prebuild + pods + simulator (first run is slow)
npx expo start --dev-client   # fast JS iteration after the first build
```

**On this Mac (Xcode 26.5):** Local `npx expo run:ios` is blocked — `xcodebuild
-showdestinations` lists no iOS Simulator destinations, only the device
placeholder with *"iOS 26.5 is not installed"* (the platform SDK component isn't
downloaded, even though the 18.6/26.3 sim runtimes are). Fix locally with
`xcodebuild -downloadPlatform iOS`, **or** skip it and use the EAS cloud
simulator build:**

```bash
# EXPO_TOKEN must be set (plain-dharma robot token from repo-root .env.local).
# eas.json "development" profile has ios.simulator:true → an unsigned .app for the sim.
eas build -p ios --profile development --non-interactive

# Download + install the latest build on a booted simulator and launch it, one step:
eas build:run -p ios --latest

# Fast JS iteration after install:
cd apps/mobile && expo start --dev-client
```

`scripts/audio-reencode-ab.sh` (repo root, throwaway) A/Bs lighter mp3 encodings
if download size becomes a concern (files are currently mp3 44.1 kHz mono 64 kbps).

## OTA updates (expo-updates)

The app can receive over-the-air (OTA) JavaScript updates via Expo Updates, without requiring a new App Store / Play Store submission. This is configured in `app.json` and `eas.json`:

- **`runtimeVersion: { policy: "appVersion" }`** in `app.json` pins OTA updates to the app's version (currently `1.0.1`). Only builds with the same version can receive OTA updates for that channel. Bumping the version (e.g., from `1.0.1` to `1.0.2`) requires a new native rebuild and starts a fresh OTA lineage for that version.
- **Per-profile channels** in `eas.json`: each build profile (development, development-device, preview, production) targets a distinct channel. When you publish an update, you specify which channel receives it (e.g., `eas update --channel production`).
- **Publish command:** `pnpm eas update --channel production -m "description of JS changes"`
- **Critical gotcha:** only builds **containing expo-updates** (build #3 onward) can receive OTA updates. The earlier TestFlight builds (#1–#2) do not have the update client and cannot pull new JS. Plan accordingly when shipping updates.

See [Expo Updates docs](https://docs.expo.dev/updates/) for full details.

## Payments & donations

Mobile carries **no Stripe key** (public or secret) and does not call Stripe directly. All payment flows route to the production web endpoint:

- **Book download donations** (`download/donate.tsx`) POSTs to `https://plaindharma.com/api/checkout` (hardcoded in `src/lib/site.ts`), which uses the **live production Stripe keys**. This is true regardless of build profile (development, preview, or production) — there is no test path on the mobile side. Stripe's webhook responses and success/cancel redirects are web-only.
- **General "Support" donations** open the browser to `/download/donate` on the live site, also using production keys.
- This design keeps payment secrets out of the app bundle (compliant and simpler) and avoids App Store policies that prohibit in-app payment for digital goods (unless the org is a registered nonprofit, which Plain Dharma is not).

## Build artifacts & deployment

EAS Build uploads a **single code-signed native binary** (.ipa for iOS, .aab for Android). The `.easignore` file controls what gets uploaded (EAS does not read `.gitignore`):

- Excludes: `node_modules/`, `.git/` (~410 MB), the heavy `public/` media (`public/illustrations/`, `public/downloads/`, `public/logo/`, and **`public/audio/**/*.mp3`**), and web-only dirs (`docs/`, `supabase/`).
- **Keeps `public/audio/**/manifest.json`** (~52 KB): `src/audio/bundled-manifests.ts` inline-imports these so the Listen panel has no first-open fetch. The blanket `public/` exclusion was replaced with targeted excludes because gitignore can't re-include children of an excluded dir. If you re-broaden it, the native build fails at the *Bundle JavaScript* phase — the OTA path hides this, since `expo export` runs locally where `public/` exists.
- This reduces the upload archive from ~439 MB to a few MB, speeding up builds.
- **Maintenance:** new patterns added to `.gitignore` must be mirrored into `.easignore` (they are not auto-synced).

Once a build is submitted to TestFlight or the Play Store, OTA updates become the primary path for rolling out JS changes (reading text, styles, UI tweaks). New native dependencies (navigation, audio, file-system changes) require a full rebuild and re-submission.

## More tab organization (completed 2026-06)

The **drill-down menu refactor (Option C)** shipped on main: `more.tsx` is now a
calm iOS-Settings-style menu with Account card (hidden when sync unavailable),
inline Settings (Appearance only), and drill-down rows for Support (Donate /
Contribute / Newsletter) and About (About / Glossary / Download the book).

New sub-screens (each with a "‹ More" back header via `SubScreen.tsx`):
`app/account.tsx`, `app/donate.tsx`, `app/contribute.tsx`, `app/newsletter.tsx`.

Relocated content:
- **Highlights & notes** → live with reading: per-talk `MarginNotesPanel` now
  shows an "All my notes & highlights →" footer link (wired in `[slug].tsx` via
  `onShowAll` prop) that opens the global `GlobalNotesPanel.tsx` (was
  `MyNotesSection`).
- **Offline audio download** → lives in the `AudioPanel` (FloatingAudioPlayer);
  `OfflineDownload.tsx` on the More tab still works but is unused.

Account/sign-out: the signed-in Account card shows status + an **inline "Sign out"
button** (no drill-down, no chevron). Signed-out card taps to `/account` and shows
a chevron. MenuRow chevron softened (opacity .45, size 16).

See [more-tab-refactor.md](./more-tab-refactor.md) for details.

## Gotchas

- **Inline-import needs relative paths** to the `.mdx` (not the package export),
  and must run under the app's babel config — hence `markdown.ts` lives in
  `apps/mobile/src`.
- **`@types/mdx`** (a hoisted web dep) declares `*.mdx` as an MDX component,
  colliding with the mobile string declaration; the mobile app's own TypeScript
  (6.0.3) resolves the local declaration correctly — run `tsc` from
  `apps/mobile`, not the repo root (root resolves the web's TS 5.x).
- **Decorative backgrounds** (`DecorativeBackground`) are dependency-free
  approximations (translucent discs for the light wash, static dots for the dark
  star field) — no canvas/SVG/blur deps; twinkle animation is a follow-up.
- **`<Link asChild>` rejects ARRAY `style` props** — wrap multi-style arrays in
  `StyleSheet.flatten([...])` (e.g., `apps/mobile/src/app/(tabs)/index.tsx`).
- **Nothing native is runtime-verified by typecheck/bundle** — playback,
  downloads, and the tab bar need a device/simulator run.
- **EAS Build bundles UNCOMMITTED working-tree changes by default** — so a
  concurrent edit (e.g. a stray dep added to the root `package.json`) leaks into
  a build and can fail the *Install dependencies* phase with
  `ERR_PNPM_OUTDATED_LOCKFILE`. Build from a clean tree, or set
  `cli.requireCommit: true` in `eas.json` to force committed-only builds.
- **Native deps fragment the OTA channel.** All production builds share
  `channel: production` + `runtimeVersion: 1.0.0`, so one `eas update` reaches
  them all. Once a build adds a native module (`expo-clipboard`,
  `expo-application`, …), JS that imports it will **crash older builds that lack
  it** if OTA'd. Rule: OTA only pure-JS changes that every live build can run;
  ship anything touching a new native module via a **rebuild**.

## Analytics, accounts & notes (added 2026-05)

- **Analytics:** `src/lib/analytics.ts` posts GA4 events via the **Measurement
  Protocol** over `fetch` (no Firebase/native SDK → OTA-safe), gated to
  production. Reads `EXPO_PUBLIC_GA_MEASUREMENT_ID` (the `G-1Y9P9S2Z8Z` app data
  stream) + `EXPO_PUBLIC_GA_API_SECRET`.
- **Telemetry** (added 2026-12): `src/lib/telemetry.ts` adds rows to `app_events` in our own Supabase, for the
  daily Slack report (`docs/architecture/ask.md`): the app opened, screens, a sutta read to the end, listening
  started, a highlight or note made, sign-in, a question asked, and JavaScript errors by kind. Each has the same
  random id as Analytics and never the account or any text. Rows are deleted after 90 days. Nothing is sent in
  development. Anything new here also needs a line in the privacy page.
- **Margin Notes** (updated 2026-06): magic-link (passwordless) Supabase auth +
  highlights/notes synced to the same `public.marginalia` table as web. Native iOS
  `UITextView` (react-native-uitextview, Fabric-only) enables paragraph-spanning
  selection. `sectionRuns.ts` flattens markdown AST to styled runs + plain text.
  Highlights paint by offset-based matching. Toolbar offers Highlight / Note /
  Copy / Share / Ask. `SelectionToolbar.tsx` measures itself and stays on the screen at every text size,
  above the selection or below it, clear of the handles.
  `SignInCard` moved to top "Account" section on More tab. See [marginalia.md](./marginalia.md) for full details.
  Reads `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  (now in development + preview EAS envs, previously production-only); the
  magic-link deep link (`mobile://auth/callback`) is allow-listed in Supabase.
  
  **Account deletion** (added 2026-06): The More tab's Account card (when signed 
  in) includes a "Delete account" option. Tapping it shows a confirmation dialog, 
  then calls `AuthContext.deleteAccount()`, which invokes `supabase/functions/delete-account` 
  (an Edge Function that requires a valid JWT). The function calls `admin.auth.deleteUser()` 
  to delete the user from Supabase Auth; `marginalia` rows cascade-delete. After 
  deletion, the user is signed out locally.
  
  **Magic-link error handling** (added 2026-06): The AuthProvider now validates 
  refreshed sessions at app startup — if the refresh token is stale/revoked, the 
  session is purged so a broken "signed in" state doesn't strand the user. The 
  `/auth/callback` screen captures deep-link-derived auth errors (expired/used links) 
  and displays them to the user instead of silently failing.
- **Env vars live as EAS environment variables** (`eas env:create --environment
  production …`), not in `eas.json` — they feed both `eas build` and
  `eas update --environment production`.
- **Build & updates panel** (`src/components/DebugInfo.tsx`, in the More tab):
  reports app/build version, channel, the riding OTA (id or "embedded") + bundle
  date, and Check/Download buttons via `expo-updates` `useUpdates()`.
- **Update now screen** (`src/components/UpdateScreen.tsx`, when to show it in `src/lib/update.ts`): covers the
  app once an update has downloaded. It only comes up just after the app opens, on Home, Read, Listen or More,
  and never while audio is playing or a talk is being recorded. "Later" hides it for that update, which then
  installs the next time the app starts fresh. An app left open also looks for updates when you come back to it.
  It can't offer a new App Store version, only updates over the air.

## App Store release workflow

Three ASC API scripts orchestrate the release from code-signed build to the store:

### 1. Draft preparation: `asc-finalize-draft.mjs`

Attaches the latest VALID build to whichever version is in
`PREPARE_FOR_SUBMISSION` and uploads the framed 6.7" screenshots from
`packages/store-assets/framed` to the en-US localization.

```bash
node --env-file=.env.local scripts/asc-finalize-draft.mjs [--dry]
```

Idempotent: re-running attaches the same build and skips the screenshot upload
if the set already has the same number of images. It deliberately does not
submit for review.

### 2. Release creation + submission: `asc-release.mjs` (NEW)

Cuts a complete App Store release in one step:
1. Finds or creates an appStoreVersion matching `apps/mobile/app.json` version
2. Sets the en-US "What's New" text
3. Attaches the latest VALID build
4. Optionally submits for App Review (with `--submit`) or leaves a ready-to-submit draft

```bash
node --env-file=.env.local scripts/asc-release.mjs --whatsnew "Loop toggle + offline caching" [--submit] [--dry]
```

**Idempotent:** re-running updates the same version in place (useful for refreshing build attachments or bumping release notes before submit).

Without `--submit`, leaves a draft for manual review in the ASC console before final submission.
Use `--dry` to preview what would happen without making changes.

### 3. TestFlight beta distribution: `asc-distribute.mjs`

Distributes a build to TestFlight beta testers via the ASC API (key wired for `eas submit`):
- Waits for the build to go `VALID`
- Sets the "What to Test" notes  
- Adds it to the internal + external beta groups (creating the internal group if needed)
- Submits the external build for Beta App Review

```bash
node --env-file=.env.local scripts/asc-distribute.mjs latest --whatsnew "…"
```

Note: external group needs Beta App Review per build; internal testers (ASC users) get builds instantly.

**Gotcha — don't pass `latest` right after `eas submit`.** `latest` resolves to
the highest build number *ASC currently knows about*, and Apple's ingest takes
5–15 minutes after the upload finishes. Run it too early and it silently
distributes the **previous** build (and overwrites that build's "What to Test"
notes). Wait for the new build to appear as `VALID`, then pass the build number
explicitly: `scripts/asc-distribute.mjs 22 --whatsnew "…"`.

**Typical flow** (1.0.1 / build #22 was released exactly this way):
1. Bump `version` in `app.json` — required once the current version is
   `READY_FOR_SALE`, and it starts a fresh OTA lineage.
2. `pnpm eas build -p ios --profile production` → native code-signed build
   (build number auto-increments; `appVersionSource` is `remote`).
3. `pnpm eas submit -p ios --profile production --latest` → upload to ASC, then
   wait for Apple to finish processing (build shows `VALID`).
4. `asc-distribute.mjs <build#> --whatsnew "…"` → TestFlight (internal testers
   immediately, external after Beta App Review).
5. `asc-release.mjs --whatsnew "…"` → draft; check it, then re-run with
   `--submit` to send it to App Review.

A JS-only change usually needs none of this — publish an OTA instead
(`pnpm eas update --channel production`). Check first with
`pnpm eas fingerprint:compare --build-id <shipped build>`: a matching
fingerprint means no native drift, so a new binary would be identical.
