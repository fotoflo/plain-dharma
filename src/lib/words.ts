/**
 * Finds a run of a sutta's words on the page, marks it and brings it into view. Used for
 * the passages an Ask answer rests on.
 *
 * Only letters are compared, because quotes come with plainer punctuation than the page.
 * The mark is a CSS highlight, so the page's own elements are left alone.
 */

const LETTER = /\p{L}/u;
const NAME = "asked-words";

export function rangeOf(words: string, root: HTMLElement): Range | null {
  const wanted = [...words.toLowerCase()].filter((c) => LETTER.test(c)).join("");
  if (!wanted) return null;
  let all = "";
  const at: { node: Text; index: number }[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const node = n as Text;
    for (let index = 0; index < node.data.length; index++) {
      // One letter in, one out, so the positions stay in step.
      const c = node.data[index].toLowerCase();
      if (c.length !== 1 || !LETTER.test(c)) continue;
      all += c;
      at.push({ node, index });
    }
  }
  const from = all.indexOf(wanted);
  if (from < 0) return null;
  const last = at[from + wanted.length - 1];
  const range = document.createRange();
  range.setStart(at[from].node, at[from].index);
  range.setEnd(last.node, last.index + 1);
  return range;
}

/** False if the words aren't there. */
export function showWords(words: string, root: HTMLElement): boolean {
  const range = rangeOf(words, root);
  if (!range) return false;
  // Older browsers only get the scroll.
  if (typeof Highlight !== "undefined" && CSS.highlights) {
    CSS.highlights.set(NAME, new Highlight(range));
  }
  const top = range.getBoundingClientRect().top + window.scrollY - window.innerHeight / 4;
  window.scrollTo({ top: Math.max(0, top) });
  return true;
}

export function clearWords() {
  if (typeof CSS !== "undefined") CSS.highlights?.delete(NAME);
}

/**
 * The words to show on the next page. Handed over in memory and not in the address, so
 * that no analytics on the page sees what an answer was about.
 */
let next: { path: string; words: string } | null = null;

export const setWordsFor = (path: string, words: string) => {
  next = { path, words };
};
/** Read more than once by React's double effects in development, so it isn't cleared here. */
export const wordsFor = (path: string) => (next?.path === path ? next.words : null);
export const forgetWords = () => {
  next = null;
};
