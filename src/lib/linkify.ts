export type Piece = { text: string; href?: string };

// An email address, a full web address, or a bare one like findahelpline.com. Bare ones need
// a common ending, so "MN 21.3" or a missing space after a full stop isn't taken for a link.
const HOST = String.raw`(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+`;
const PATH = String.raw`(?:\/(?:[\w\-./~%?=&#+]*[\w/=#-])?)?`;
const ADDRESS = new RegExp(
  String.raw`(?<![\w@./-])(?:` +
    String.raw`(?<mail>[\w.+-]+@${HOST}[a-z]{2,})` +
    String.raw`|(?<full>https?:\/\/${HOST}[a-z]{2,}${PATH})` +
    String.raw`|(?<bare>(?:www\.${HOST}[a-z]{2,}|${HOST}(?:com|org|net|edu|gov|info|app|io|sh|vc|co)(?:\.[a-z]{2})?)${PATH})` +
    String.raw`)(?![\w@])`,
  "gi",
);

/** Splits text at the web and email addresses in it. */
export function linkify(text: string): Piece[] {
  const pieces: Piece[] = [];
  let at = 0;
  for (const m of text.matchAll(ADDRESS)) {
    if (m.index > at) pieces.push({ text: text.slice(at, m.index) });
    const { mail, full } = m.groups!;
    pieces.push({ text: m[0], href: mail ? `mailto:${mail}` : (full ?? `https://${m[0]}`) });
    at = m.index + m[0].length;
  }
  if (at < text.length) pieces.push({ text: text.slice(at) });
  return pieces;
}
