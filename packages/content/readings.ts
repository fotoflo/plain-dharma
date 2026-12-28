/**
 * The daily readings: passages from the published talks that make sense alone.
 *
 * Only where each one starts and ends is written here, as the opening words of
 * its first and last paragraph. The words come from the talk itself, so a
 * reading always says what the talk says. After changing a talk or this list,
 * run `pnpm check-readings`.
 *
 * One is shown a day, in this order, then round again. Neighbours come from
 * different talks. AI drafts don't belong here until a person has reviewed them.
 */

import type { Locale, SuttaSlug } from "./index";
import type { MoreSuttaSlug } from "./more";
import { sectionIdFromHeading } from "./narration";

/** Opening words of the first paragraph and, when there are more, of the last. */
type Span = [from: string, to?: string];

export type Reading = {
  /** In links and scheduled notifications, so never reuse or rename one. */
  id: string;
  slug: SuttaSlug | MoreSuttaSlug;
  en: Span;
  /** The six core talks only; the others have no Chinese. */
  zh?: Span;
  /**
   * The Buddha speaks all of it. A quote mark whose partner is outside the
   * passage is left off.
   */
  speech?: true;
};

export const READINGS: Reading[] = [
  {
    id: "live-well",
    slug: "loving-kindness",
    en: ["Here's what someone should do", "And never do even the smallest"],
    zh: ["想要活得好", "哪怕是最小的一件事"],
  },
  {
    id: "dont-take-my-word",
    slug: "how-to-decide",
    en: ["Here's the thing.", "None of those"],
    zh: ["是这样的。", "这十样东西"],
    speech: true,
  },
  {
    id: "where-the-mind-leans",
    slug: "two-kinds-of-thought",
    en: ["Whatever you keep thinking about", "Think of a cowherd"],
    speech: true,
  },
  {
    id: "the-breath",
    slug: "mindfulness",
    en: ["Here's where to start.", "Think of someone skilled"],
    zh: ["先从这里开始", "想象一个手艺"],
    speech: true,
  },
  {
    id: "the-mirror",
    slug: "advice-to-rahula",
    en: ["What do you think, Rāhula?", "After you've done it"],
  },
  {
    id: "the-middle-path",
    slug: "first-talk",
    en: ["If you've left ordinary life", "That's the middle path I found"],
    zh: ["如果你已经离开了", "这就是我找到的那条"],
    speech: true,
  },
  {
    id: "a-smaller-peg",
    slug: "stop-bad-thoughts",
    en: ["Say you're thinking about something", "It's like a skilled carpenter"],
    speech: true,
  },
  {
    id: "a-direct-road",
    slug: "mindfulness",
    en: ["There's a direct road", "What four?"],
    zh: ["有一条路是直接的", "哪四样"],
    speech: true,
  },
  {
    id: "the-body-isnt-you",
    slug: "not-self",
    en: ["Here's something to look at closely", "If the body really were you"],
    zh: ["有件事你仔细看一下", "如果这个身体真的是你"],
    speech: true,
  },
  {
    id: "may-everyone-be-happy",
    slug: "loving-kindness",
    en: ["Now, hold this wish", "May all of them"],
    zh: ["把这个愿望放在心里", "愿他们每一个"],
  },
  {
    id: "eight-excuses",
    slug: "eight-excuses",
    en: ["The Buddha said to the monks", "Those are the eight excuses"],
  },
  {
    id: "whatever-youre-feeling",
    slug: "mindfulness",
    en: ["Whatever you're feeling", "And you can notice a finer layer"],
    zh: ["不管你正在感受什么", "你还可以再细一层"],
    speech: true,
  },
  {
    id: "on-fire",
    slug: "fire-sermon",
    en: ["Everything is on fire", "Burning with what?"],
    zh: ["一切都在燃烧", "烧的是什么火"],
    speech: true,
  },
  {
    id: "the-stick-in-his-mouth",
    slug: "prince-abhaya",
    en: ["Prince, that baby on your lap", "Why? Because a Buddha cares"],
  },
  {
    id: "test-it-yourself",
    slug: "how-to-decide",
    en: ["Test it yourself", "Then there's your answer"],
    zh: ["你自己去试", "那答案不就出来了"],
  },
  {
    id: "seeing-clearly",
    slug: "kaccana",
    en: ["The Buddha was staying at Sāvatthī", "That, Kaccāna, is seeing clearly"],
  },
  {
    id: "wherever-your-body-is",
    slug: "mindfulness",
    en: ["Wherever your body is", "Then take this into everything"],
    zh: ["不管你的身体在干什么", "然后把这个带进"],
    speech: true,
  },
  {
    id: "a-heart-without-limit",
    slug: "loving-kindness",
    en: ["Don't deceive anyone", "Let that goodwill fill"],
    zh: ["不要骗任何人", "让那份善意"],
  },
  {
    id: "two-kinds-of-thought",
    slug: "two-kinds-of-thought",
    en: ["Before I woke up", "I'd be practicing"],
    speech: true,
  },
  {
    id: "four-truths",
    slug: "first-talk",
    en: ["Suffering. Being born", "The way there."],
    zh: ["苦。 出生是苦", "通往那里的路"],
  },
  {
    id: "seven-qualities",
    slug: "mindfulness",
    en: ["Notice the qualities that support"],
    zh: ["留意那些好用的质地"],
    speech: true,
  },
  {
    id: "the-elephants-trunk",
    slug: "advice-to-rahula",
    en: ["Imagine a king's elephant", "It's the same with anyone"],
    speech: true,
  },
  {
    id: "does-it-last",
    slug: "not-self",
    en: ["Tell me — is the body", "No. It doesn't."],
    zh: ["告诉我——身体", "讲不通。"],
  },
  {
    id: "whats-in-the-way",
    slug: "mindfulness",
    en: ["Notice what's getting in the way"],
    zh: ["留意那些挡在路上的东西"],
    speech: true,
  },
  {
    id: "the-roots-of-trees",
    slug: "two-kinds-of-thought",
    en: ["Here are the roots of trees"],
    speech: true,
  },
  {
    id: "five-trades",
    slug: "trades",
    en: ["The Buddha said to the monks", "These are the five kinds"],
  },
  {
    id: "who-is-telling-the-truth",
    slug: "how-to-decide",
    en: ["The Buddha was traveling", "Of course you're unsure"],
    zh: ["佛陀在路上走", "我懂你们为什么"],
  },
  {
    id: "the-deer",
    slug: "two-kinds-of-thought",
    en: ["Imagine a big herd of deer", "The decoys are craving"],
    speech: true,
  },
  {
    id: "the-state-of-your-mind",
    slug: "mindfulness",
    en: ["Now turn the same clear attention", "You simply recognize the movements"],
    zh: ["现在把同样这种", "你只是老老实实地给"],
    speech: true,
  },
  {
    id: "as-long-as-youre-awake",
    slug: "loving-kindness",
    en: ["Whether you're standing", "And the one who lives like this"],
    zh: ["不管你是站着", "而这样活下去"],
  },
  {
    id: "the-chariot",
    slug: "prince-abhaya",
    en: ['Sir," said Abhaya, "clever people', "It's the same with me, prince"],
  },
  {
    id: "not-mine",
    slug: "not-self",
    en: ["So here's how to see it", "When you really see this"],
    zh: ["所以要这样看", "当你真的看见这件事"],
    speech: true,
  },
  {
    id: "how-attachment-forms",
    slug: "mindfulness",
    en: ["Notice how attachment forms"],
    zh: ["留意自己是怎么被钩住的"],
    speech: true,
  },
  {
    id: "eight-reasons",
    slug: "eight-excuses",
    en: ["And there are eight reasons", "Those are the eight reasons"],
    speech: true,
  },
  {
    id: "nothing-to-fear",
    slug: "how-to-decide",
    en: ["And here's something to set your mind", "Either way, they come out fine"],
    zh: ["再给你们一样东西", "不管哪一种结果"],
    speech: true,
  },
  {
    id: "a-sack-of-grain",
    slug: "mindfulness",
    en: ["Now look at this body honestly", "Picture a sack"],
    zh: ["现在老老实实地看一遍", "想一只袋子"],
    speech: true,
  },
  {
    id: "the-water-pot",
    slug: "advice-to-rahula",
    en: ['Rāhula," said the Buddha, "do you see', "A monk who tells a lie on purpose, and isn't ashamed, is like this. He's empty"],
  },
  {
    id: "the-night-he-woke-up",
    slug: "two-kinds-of-thought",
    en: ["My energy was steady", "Each time, the darkness went"],
    speech: true,
  },
];

const LIST_MARK = /^(\s*(?:\d+\.|[-*])\s+)/;

/** Takes off a quote mark that opens or closes outside the line. */
function dropLoneQuotes(line: string): string {
  const mark = LIST_MARK.exec(line)?.[0] ?? "";
  const text = line.slice(mark.length);
  const count = (c: string) => text.split(c).length - 1;
  const lone = count('"') % 2 !== 0 || count("「") !== count("」");
  if (!lone) return line;
  const opened = text.replace(/^["「]/, "");
  return mark + (opened !== text ? opened : text.replace(/["」]\s*$/, ""));
}

/** What a paragraph says first, without the marks around it. */
const opening = (block: string) =>
  block.replace(/\*/g, "").replace(/^[\s"「>]+/, "");

/**
 * Cuts a reading out of its talk's Markdown body (no frontmatter or pause
 * cues). Null when the talk no longer has those words, or they cross a heading.
 */
export function cutReading(
  reading: Reading,
  locale: Locale,
  body: string,
): { markdown: string; sectionId: string } | null {
  const span = locale === "zh" ? reading.zh : reading.en;
  if (!span) return null;
  const [from, to] = span;
  const blocks = body
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  const first = blocks.findIndex((b) => opening(b).startsWith(from));
  if (first < 0) return null;
  const last = to
    ? blocks.findIndex((b, i) => i > first && opening(b).startsWith(to))
    : first;
  if (last < 0) return null;
  const cut = blocks.slice(first, last + 1);
  if (cut.some((b) => b.startsWith("#"))) return null;
  const heading = blocks
    .slice(0, first)
    .reverse()
    .find((b) => b.startsWith("## "));
  const text = cut.join("\n\n");
  return {
    markdown: reading.speech ? text.split("\n").map(dropLoneQuotes).join("\n") : text,
    sectionId: heading ? sectionIdFromHeading(heading.slice(3).trim()) : "opening",
  };
}
