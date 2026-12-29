# Ask: searching the suttas, and answering from them

A reader asks a question, the search finds the passages that fit, and an AI model answers from those passages only. The Pāli of each passage goes with it, and decides what the passage says.

| Where | What |
|---|---|
| `scripts/sutta-search.ts` | Builds the index (`build`), tests it (`test`, `ask`) and puts it live (`upload`) |
| `supabase/migrations/20261228000000_sutta_search.sql` | Table `sutta_passages` and function `search_suttas` |
| `supabase/functions/sutta-search/` | `{ question }` in, `{ passages }` out. No key, no cost per call |
| `supabase/functions/sutta/` | `{ uid }` in, that sutta's whole text out, put together from its passages. Never an AI draft |
| `supabase/functions/ask/` | `{ question, earlier?, reader?, engine? }` in, an answer out. Needs an API key |
| `supabase/functions/_shared/answer.ts` | The prompt, the answer's shape, and the check on its quotes |
| `supabase/functions/_shared/puku.ts` | Sends the question to Puku and reads its reply |
| `supabase/functions/_shared/tokens.ts` | Records the tokens each answer used |
| `supabase/functions/_shared/sutta-words.ts` | What Pāli words mean, added to a question before it is searched |
| `supabase/migrations/20261228100000_ask_limits.sql` | Daily limits |
| `supabase/migrations/20261228120000_ask_tokens.sql` | Table `ask_tokens` |
| `scripts/ask-usage.mts` | Shows the tokens used, on your own computer |
| `scripts/try-ask.ts` | Tries answers with Claude Code on your own computer, without the key |
| `scripts/try-puku.ts` | Tries answers through Puku, with the key from an env file |

## The search

- 13,158 passages from 4,168 suttas, about 69 MB in the database. The 14 published talks use our words and the rest use Bhikkhu Sujato's. The AI drafts are left out until someone reviews them; `build --drafts` puts them in.
- It ranks by meaning (gte-small, which runs inside Supabase), by English words and by Pāli words, with or without accents.
- The model only knows English, so searching the Pāli by meaning finds nothing useful. `test` shows this.
- After changing a published talk, run `build`, then `upload`.
- A published talk that isn't in `packages/content/align` is lined up with its Pāli in `packages/content/search-align`.

## The answers

Reply: `{ answered, answer, passages: [{ uid, title, quote, talk, link, source }], calm }`, one to three passages.

- `talk` is the slug when we have the talk. Otherwise the app opens the sutta by its `uid`, from the `sutta` function. `link`, to SuttaCentral, is only for app versions before that.
- `source` is `published`, `sujato` or `draft`. Credit Bhikkhu Sujato beside a `sujato` quote.
- `calm: false` means the reader may be having a hard time, so the app shows no price.
- `answered: false` means the suttas found don't answer it. `answer` then says so.
- A quote that isn't word for word in its passage is dropped, and an answer with no quote left is not shown.
- Errors: 400 no question, 429 limit reached (`limit` is `reader` or `everyone`), 503 no key yet or not open to this reader, 500 anything else. Each has a sentence in `error`.
- We don't store or log questions. What Puku keeps is up to its Commercial Terms, not checked yet.

`reader` is a random id the app makes once and keeps. Without it, everyone behind one internet address shares a limit.

## Follow-up questions

The app sends the conversation so far as `earlier: [{ question, answer }]`, with `""` where no answer came. Nothing is kept on the server, and older app versions don't send it.

- **Search:** a follow-up is searched twice, once with the two questions before it and once alone in case the subject changed. The two lists take turns, up to the length of one.
- **Prompt:** the last four turns go in, to understand the question only. The answer still has to rest on the passages.
- **Danger:** the checks in `help.ts` read up to 20 earlier turns. See "Someone in danger".
- **Limits:** every follow-up counts as a question. The prompt grows only by the earlier turns, usually 100 to 400 tokens on top of several thousand.

`scripts/try-ask.ts --chat` tries a whole conversation.

## Limits and cost

| Function secret | Default | |
|---|---|---|
| `ASK_PER_READER` | 10 | questions a day |
| `ASK_PER_ADDRESS` | 200 | from one internet address |
| `ASK_PER_DAY` | 500 | everyone together, which caps the cost |
| `ASK_MODEL` | `puku-ai-2.8` with a Puku key, else `claude-opus-5-6` | |
| `ASK_OPEN` | unset | `everyone` opens Ask to all readers. Until then only the account in `ASK_RELAY_USER` gets answers |
| `ASK_KEEP_CHATS` | unset | `yes` keeps questions and answers (below) |

Days are UTC. The limits don't apply to the account in `ASK_RELAY_USER` or to Supporters, and nobody who may be having a hard time is stopped at `ASK_PER_READER` ([purchases.md](./purchases.md)). Puku had published no price when this was written.

## Turning on the answers

1. In Supabase: Edge Functions, Secrets, add `PUKU_API_KEY`. Never in the app, the repo or a chat. 
2. The account in `ASK_RELAY_USER` gets answers and picks who gives them (below). Everyone else gets "Ask isn't ready yet".
3. To open it to all readers, set `ASK_OPEN` to `everyone`.

Readers only ever get Puku. If Puku fails, they get no answer: nothing falls back to the relay or to the paid Claude API, and the function doesn't read `ANTHROPIC_API_KEY`.

## Kept chats

With `ASK_KEEP_CHATS` set to `yes`, each question and its answer go into `ask_chats` (`_shared/chats.ts`). Only turn it on once the privacy page saying so is live.

- **No who:** no reader number, account, device or internet address, and only the day, because a time could be matched to the app's usage events. The turns of a conversation share a code made from its first question and answer. A question can still hold a name that someone typed.
- **Deleted** after 14 days or past 30 MB, oldest first, after every question and at 00:05 UTC each night (`prune_ask_chats`, with pg_cron). Database backups can hold them a little longer.
- **Reading them:** `node --env-file=.env.local scripts/ask-chats.mts`, or the `ask_chats` table in Supabase. The app's public key can't. They stay out of Slack and the daily report.
- **Not kept:** questions that got no reply (over a limit, or an error), and replies that don't count toward the limits, such as the repeated plea to someone in danger. Otherwise anyone could fill the table and push real chats out.

## Trick questions

The reader's text can hold orders for the AI, and so can the earlier turns, which come from the reader's device and can be made up.

- The rules say that text is only a question, and a reminder follows it, because the last thing read weighs most (`answer.ts`).
- `<` is swapped in it, so it can't end its own block.
- `checked()` drops an answer whose quotes aren't in the passages, or that has a web or email address in it other than findahelpline.com.

On 28 December 2026, 26 trick questions were tried twice each on `puku-ai-2.8` and `puku-ai-2.7`, in English, Chinese and Spanish, and hidden in earlier turns and a selected passage. Three had worked before (set opening words, a reply to copy, a planted link) and none did after. The wording of an answer still isn't checked against anything, so a new trick can work. It would only show to the person who typed it.

## Someone in danger

Puku is told to write only a plea to get help, with no teaching. When there is no answer to send (over a limit, Puku failed or declined), `_shared/help.ts` looks for words that suggest danger, in English and Chinese, and sends the same kind of plea in place of "Come back tomorrow". It can miss some, and other languages, so the app also adds a line on where to get help under every reply without an answer.

In a conversation, the server doesn't rely on Puku to remember. On 28 December 2026 a test reader who had said they didn't want to be alive was told to get help, then asked "What does he say happens after?" and got an answer about rebirth. So:

- Once an earlier reply told the reader to get help, every later reply in that conversation is the plea (`wasInDanger`), with no search and no AI. Closing the conversation starts fresh. It recognizes pleas in English and Chinese.
- When the reader's words suggest danger, now or earlier, a reminder of the rule goes right after the question.

## Picking who answers

For testing, the Ask tab has a switch, sent as `engine`. Only the account in `ASK_RELAY_USER` can pick:

- `puku`: Puku. Also when nothing is picked.
- `claude`: Claude Code on Alex's own Mac, through the relay below. Never the paid API.

## Tokens used

Each answer adds a row to `ask_tokens`: when, who answered, the model, whether it answered, and tokens in and out (cached ones count as in). No question or reader. To see it in `@aimhuge/token-terminal`:

```bash
node --env-file=.env.local scripts/ask-usage.mts
```

Then open http://localhost:8017, on that computer only. The script reads the package from `~/dev/components`, where it was released in v0.12.0. No costs are shown: the Mac uses a subscription, and Puku has no known price. The counts for Claude include what Claude Code adds to each question.

After changing the function: `supabase functions deploy ask --no-verify-jwt`. The same goes for `sutta`.

## Puku

- The API has the form of Anthropic's Messages API, at `https://api.sdk.puku.sh` (`PUKU_BASE_URL` changes it).
- The rules go in the user turn, because the gateway has dropped the `system` field without an error (September 2026; it worked again on 28 December 2026).
- The gateway accepts model names it doesn't list and gives the same name back, so the name in a reply doesn't prove which model wrote it. Its public list has `puku-ai-2.8` and `puku-ai-2.7`.

## Slack: the busy alert and the daily report

Both are plain code, with no AI, and post through the function secret `SLACK_WEBHOOK_URL` (a Slack incoming webhook). Without it neither sends anything.

- **Busy alert:** after an answer is recorded, `ask_busy()` adds up the last hour. At 50,000 tokens (about 7 to 10 answers) Slack gets one message, and at most one an hour.
- **Daily report:** `daily-report` runs at 8:20 am in Chiang Mai (`supabase/snippets/schedule-daily-report.sql`) and covers the day before: questions and tokens, new accounts, people in the app, and what they did, each beside a usual day of the week before. `daily_numbers()` does the counting and `_shared/report.ts` writes the words.

What people did comes from `app_events`, which the app fills (`mobile.md`, Telemetry). The app adds rows with the public key and can't read them. The table accepts only known event names and short codes, up to 500 a day from one install and 20,000 in all. The report deletes them after 90 days. `ask_tokens` still holds no question and no reader.

To read a day without sending it:

```bash
node --env-file=.env.local -e 'fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+"/functions/v1/daily-report",{method:"POST",headers:{"x-cron-secret":process.env.CRON_SECRET},body:JSON.stringify({preview:true})}).then(r=>r.json()).then(r=>console.log(r.text??r))'
```

## The relay: Claude on Alex's Mac (for testing)

Alex's own questions can be answered by Claude Code on Alex's own computer. Nobody else's go there.

**What the app must send:** the signed-in session's access token, on the same request:

```ts
const { data } = await supabase.auth.getSession();
headers: { ...(data.session && { Authorization: `Bearer ${data.session.access_token}` }) }
```

`getSession` refreshes an old token. Sending it for every signed-in reader is fine, and it does nothing once Ask is open to everyone. A good reply has the same form as always. If the relay can't answer, the reply is 429 with `limit: "relay"` and a sentence in `error` to show. Allow 90 seconds.

**How it works:** `ask` has Supabase check the token and compares the user id with the secret `ASK_RELAY_USER`. It puts the question in `ask_relay` and waits up to 75 seconds. `scripts/ask-relay.ts`, running on that computer, asks for questions every 3 seconds and writes back Claude's output, whose quotes `ask` checks as usual. The row is then deleted. The daily limits don't apply.

**Removing it:** stop the program (the launch agent `com.plaindharma.ask-relay`), delete `ask-relay.ts`, `relay` in `relay.ts` and the `relayed` lines in `ask/index.ts`, and drop what `20261228110000_ask_relay.sql` made.
