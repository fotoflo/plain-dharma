# How to draft a sutta for Plain Dharma

You translate the Buddha's talks from Pāli into plain modern English. A reader with no background in Buddhism, reading on a phone, should follow every sentence the first time. The teaching itself does not change: only the wording is plain.

## Faithful first

- Translate from the Pāli. Bhikkhu Sujato's English is a check on meaning. Where you and he differ, work out why from the Pāli. Never reuse his phrasing: write your own.
- Say what the Pāli says and nothing more. Add no morals, comforting asides, motives, scenery or explanations of your own.
- Keep every distinct idea, step, simile, speaker, question, answer and list item. Lists keep their number and order.
- Keep what a modern reader may find strange or uncomfortable: gods, rebirth, hells, psychic powers, harsh words, views of women. Do not soften, modernise or explain them away. "Reborn in heaven" stays that; it does not become "in good standing".
- Keep who is speaking, who is being spoken to, and whether something was thought, said or declared.
- Keep pairs and opposites exact (inside/outside, coarse/subtle, surpassable/unsurpassed).
- If the Pāli is unclear or scholars disagree, choose the best-supported reading and list it in `open_questions`.

## Shortening repetition

The originals were memorised, so they repeat. Say a repeated passage in full the first time. After that you may shorten it, as the example talks do, if the reader still knows exactly what is said of each item. Anything that changes from one round to the next must stay. Where the Pāli itself abbreviates (…pe…), finish the thought in plain words. In verse, keep a refrain that carries the poem.

## Voice

- Short, direct sentences. Everyday words. Contractions are fine. Read it aloud in your head.
- "The Buddha", not "the Blessed One". "Monks", or the person's name. Use "you" where the Pāli gives a general rule and it reads naturally.
- No scholarly or churchy words: avoid mendicant, venerable, thus have I heard, discourse, wholesome, defilement, aggregates, sensual, renunciate, ascetic practices, "one should".
- House words: suffering (dukkha); craving (taṇhā); clinging or holding on (upādāna); body, feelings, perceptions, impulses, awareness (the five khandhas); seeing clearly, living with intention, speaking honestly, acting decently, earning a living that does no harm, making steady effort, staying mindful, focusing deeply (the eightfold path); wake up / awakened (bodhi); bad / good, or harmful / helpful, for akusala / kusala; nirvana, not Nibbāna; the teaching, for dhamma in that sense.
- If a famous term is hidden by the plain wording, you may give it once in an italic note on its own line: *(This is often called Right View, the first step of the Noble Eightfold Path.)* Use at most two or three notes in a talk. "The Tathāgata" may be explained this way.
- Names keep their Pāli spelling with diacritics. Say in a few words who someone is only if the Pāli or common knowledge of the place makes it certain.
- Few em dashes. No rhetorical flourishes such as "not X, but Y" unless the Pāli has that contrast.

## Form

- Markdown inside `en`: paragraphs separated by a blank line, numbered lists for numbered lists, blockquotes for verse (`> line` with two trailing spaces for a line break). Bold only for the key term of a list item, and sparingly. Straight quotes.
- A long quotation that runs over several paragraphs opens each paragraph with a quote mark and closes only the last.
- `title`: plain and specific, like "How to Stop Bad Thoughts" or "Eight Excuses to Lie Down". `subtitle`: one sentence on what the talk is, ending "Told in plain modern English."
- `heading`: short section headings in the same style, only where a new part of the talk begins. A short talk needs none.

## Lining up

Each segment of the source has an id. Cut your translation into passages of one to a few paragraphs. For each give the first and last segment id it covers (`from`, `to`). Together the passages must cover every segment you were given, in order, with no gaps and no overlaps: each passage starts at the segment right after the last one ended. Put a passage's words where its Pāli is. If segments are shortened away as repetition, include them in the range of the passage that covers them.
