# Ask: searching the suttas, and answering from them

A reader asks a question, the search finds the passages that fit, and Claude answers from those passages only. The Pāli of each passage goes with it, and decides what the passage says.

| Where | What |
|---|---|
| `scripts/sutta-search.ts` | Builds the index (`build`), tests it (`test`, `ask`) and puts it live (`upload`) |
| `supabase/migrations/20261228000000_sutta_search.sql` | Table `sutta_passages` and function `search_suttas` |
| `supabase/functions/sutta-search/` | `{ question }` in, `{ passages }` out. No key, no cost per call |
| `supabase/functions/ask/` | `{ question, reader? }` in, an answer out. Needs an API key |
| `supabase/functions/_shared/answer.ts` | The prompt, the answer's shape, and the check on its quotes |
| `supabase/functions/_shared/sutta-words.ts` | What Pāli words mean, added to a question before it is searched |
| `supabase/migrations/20261228100000_ask_limits.sql` | Daily limits |
| `scripts/try-ask.ts` | Tries answers with Claude Code on your own computer, without the key |

## The search

- 13,158 passages from 4,168 suttas, about 69 MB in the database. The 14 published talks use our words and the rest use Bhikkhu Sujato's. The AI drafts are left out until someone reviews them; `build --drafts` puts them in.
- It ranks by meaning (gte-small, which runs inside Supabase), by English words and by Pāli words, with or without accents.
- The model only knows English, so searching the Pāli by meaning finds nothing useful. `test` shows this.
- After changing a published talk, run `build`, then `upload`.
- A published talk that isn't in `packages/content/align` is lined up with its Pāli in `packages/content/search-align`.

## The answers

Reply: `{ answered, answer, passages: [{ uid, title, quote, talk, link, source }] }`, one to three passages.

- `talk` is the slug when we have the talk. Otherwise `link` goes to the passage on SuttaCentral.
- `source` is `published`, `sujato` or `draft`. Credit Bhikkhu Sujato beside a `sujato` quote.
- `answered: false` means the suttas found don't answer it. `answer` then says so.
- A quote that isn't word for word in its passage is dropped, and an answer with no quote left is not shown.
- Errors: 400 no question, 429 limit reached (`limit` is `reader` or `everyone`), 503 no key yet, 500 anything else. Each has a sentence in `error`.
- Questions are not stored or logged.

`reader` is a random id the app makes once and keeps. Without it, everyone behind one internet address shares a limit.

## Limits and cost

| Function secret | Default | |
|---|---|---|
| `ASK_PER_READER` | 10 | questions a day |
| `ASK_PER_ADDRESS` | 40 | from one internet address |
| `ASK_PER_DAY` | 100 | everyone together, which caps the cost |
| `ASK_MODEL` | `claude-opus-5-6` | |

Days are UTC. In tests an answer cost 6 to 8 cents, so 100 a day is about $6 to $8 a day at most use.

## Turning on the answers

1. Make an API key in the Claude Console, in a workspace of its own with a monthly spend limit.
2. In Supabase: Edge Functions, Secrets, add `ANTHROPIC_API_KEY`. Never in the app, the repo or a chat.

The limits table and the function are already live. Without the key the function replies "Ask isn't ready yet". After changing it: `supabase functions deploy ask --no-verify-jwt`.

## Until there's a key: the relay (temporary)

Alex's own questions can be answered by Claude Code on Alex's own computer. Everyone else still gets "Ask isn't ready yet".

**What the app must send:** the signed-in session's access token, on the same request:

```ts
const { data } = await supabase.auth.getSession();
headers: { ...(data.session && { Authorization: `Bearer ${data.session.access_token}` }) }
```

`getSession` refreshes an old token. Sending it for every signed-in reader is fine, and it does nothing once there's a key. A good reply has the same form as always. If the relay can't answer, the reply is 429 with `limit: "relay"` and a sentence in `error` to show. Allow 90 seconds.

**How it works:** `ask` has Supabase check the token and compares the user id with the secret `ASK_RELAY_USER`. It puts the question in `ask_relay` and waits up to 75 seconds. `scripts/ask-relay.ts`, running on that computer, asks for questions every 3 seconds and writes back Claude's output, whose quotes `ask` checks as usual. The row is then deleted. The daily limits don't apply.

**Turning it off:** saving `ANTHROPIC_API_KEY` is enough. To remove it, stop the program (the launch agent `com.plaindharma.ask-relay`), unset `ASK_RELAY_USER`, delete `relay.ts`, `ask-relay.ts` and the `relayed` lines in `ask/index.ts`, and drop what `20261228110000_ask_relay.sql` made.
