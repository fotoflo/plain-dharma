# The website's reader: player, menu, Ask and what it remembers

What the website shares with the app beyond the text. The app's side is in `mobile.md`, the Ask service in `ask.md`.

| Where | What |
|---|---|
| `src/components/player/Player.tsx` | The one audio player, in the layout. Plays the six talks as one playlist |
| `src/components/player/PlayerBar.tsx`, `PlayerSheet.tsx`, `PlaylistList.tsx` | The bar, the panel, and the list of talks (also on `/listen`) |
| `src/components/talk/TalkMenu.tsx` | The "•••" button: listen, share, my notes, text settings |
| `src/components/talk/ReadingTracker.tsx` | After a talk's text: counts readings, remembers the place, shows an Ask passage |
| `src/components/talk/HomeToday.tsx` | "Carry on" and today's reading on Home |
| `src/components/ask/` | `/ask`, the panel for a selected passage, and `/sutta?uid=` |
| `src/lib/ask.ts`, `words.ts` | Calls the `ask` function, and marks a run of words on the page |
| `src/lib/reads.ts`, `place.ts`, `saved.ts` | What is kept in local storage |
| `packages/content/{talk,readings,topics}.ts` | Shared with the app |

## The player

- `getPlaylist(locale)` in `src/content/audio.ts` makes the playlist at build time. A page passes it to a button, and the player keeps it from then on.
- The `<audio>` element is never unmounted, so moving between pages doesn't stop it (bug fix 003), and its listeners are attached once (bug fix 004).
- The page scrolls along if it is the talk being read out: a talk's page has `data-talk` and `data-locale`, and `/read` has ids like `not-self--opening`. It doesn't scroll while text is selected.
- `--player-bar` on `<html>` is the bar's height while something is loaded. Anything fixed to the foot of the screen should add it.
- `/read?play=1` and `/listen?play=1` start from the first talk.
- `AudioPlayer.tsx` is only for the samples on `/how-it-was-made`. Any other sound on a page pauses the player.

## Ask

- English only. A question in Chinese finds nothing useful yet, so `/zh` has no Ask.
- No key: the function takes questions from anyone, and the app and the website share its daily limits (`ask.md`). The reader id is a random number in local storage, used for nothing else.
- **Questions stay out of analytics.** PostHog skips anything inside `ph-no-capture`, and the passage to open is handed to the next page in memory (`setWordsFor`), not in its address. Keep both when changing it: the privacy page promises this.
- **Donation cards** (`DonateCard`, `src/lib/donation-card.ts`). One shows under the third answer of the reader's day, once a day, and doesn't block the next question. After a reply that isn't an answer it doesn't come that day. The other shows where the day's questions are used up, without Keep asking.
- **Neither shows for the rest of a day** on which the reader's words sound like danger, grief, illness or money trouble, or a reply told them to get help. The word lists are English and wide, because a false match only means nobody is asked for money. Words with accents or in another alphabet count as a match, but they can miss another language written without them.
- At that stop the question field stays open, because the server still sends the help reply to someone whose words suggest danger.
- The limits start again at midnight UTC, so the stop gives the time where the reader is.
- `/sutta?uid=mn21` shows a sutta from the `sutta` function. Search engines are kept off it.
- Web and email addresses in a reply are links (`LinkedText`), because the server writes them as plain text, like the one in `help.ts`. `AskPanel` keeps clicks on them from reaching Google Analytics, which would record the address.
- A passage is marked with a CSS highlight (`::highlight(asked-words)`), so React's elements aren't touched. Older browsers only scroll to it.

## Kept in the browser

| Key | What |
|---|---|
| `pd-reads` | How often each talk was read to the end |
| `pd-place` | The last section read or heard |
| `pd-ask-reader` | The random id for Ask's daily limit |
| `pd-ask-today` | How many answers Ask gave today, and which donation cards are off for the day |
| `pd-audio-loop` | Loop on or off |

A reading counts as in the app: to the end by hand, with the page open for at least a third of a normal reading time.

## Only in the app

The daily reminder, saving the narration, recording a talk, and the switch between Puku and Claude.
