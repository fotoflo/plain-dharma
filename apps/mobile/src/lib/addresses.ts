// Finds web and email addresses in plain text, such as "findahelpline.com".

// Few endings on purpose, so a missing space after a full stop doesn't make a link.
const NAME = String.raw`(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:(?:org|co|gov|com|net)\.[a-z]{2}|com|org|net|gov|edu|info|sh|vc)(?![a-z0-9-]|\.[a-z0-9])`;
const ADDRESS = new RegExp(
  String.raw`(?<![a-z0-9@._/-])(?:([a-z0-9._%+-]+@${NAME})|(https?:\/\/[^\s<>"“”‘’（）、，。；！？]+|${NAME}(?:\/[a-z0-9\-._~%/?#=&+]*)?))`,
  "gi",
);

export type Piece = { text: string; url?: string };

export function split(text: string): Piece[] {
  const pieces: Piece[] = [];
  let from = 0;
  for (const m of text.matchAll(ADDRESS)) {
    // The full stop or bracket after an address belongs to the sentence.
    const found = m[0].replace(/[.,;:!?'")\]*]+$/, "");
    if (m.index > from) pieces.push({ text: text.slice(from, m.index) });
    const url = m[1] ? `mailto:${found}` : /^https?:/i.test(found) ? found : `https://${found}`;
    pieces.push({ text: found, url });
    from = m.index + found.length;
  }
  if (from < text.length) pieces.push({ text: text.slice(from) });
  return pieces;
}
