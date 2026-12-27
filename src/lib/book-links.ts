// Single source of truth for the editions of the book sold on Amazon.
//
// We don't sell anything — Amazon does, at its own price; every format on
// this site stays free (CC0). These are informational pointers only.
//
// Visible links carry the Amazon Associates tag (the footer carries the
// required disclosure); structured data uses the untagged canonical URLs.

/** Amazon Associates tracking id. */
const AMAZON_TAG = "plaindharma-20";

/**
 * Untagged canonical product URLs — used in structured data, where an
 * affiliate parameter doesn't belong. The paperback's ISBN-10 (1891328395,
 * ISBN-13 978-1-891328-39-8, the replacement edition; …-38-1 is retired)
 * doubles as its ASIN; the Kindle edition is ASIN B0H4W4TVGM (from the paperback listing's format swatch).
 */
export const BOOK_LINKS_CANONICAL = {
  amazonPaperback: "https://www.amazon.com/dp/1891328395",
  amazonKindle: "https://www.amazon.com/dp/B0H4W4TVGM",
} as const;

/** Tagged links for visible CTAs. Mirrors apps/mobile/src/lib/links.ts. */
export const BOOK_LINKS = {
  amazonPaperback: `${BOOK_LINKS_CANONICAL.amazonPaperback}?tag=${AMAZON_TAG}`,
  amazonKindle: `${BOOK_LINKS_CANONICAL.amazonKindle}?tag=${AMAZON_TAG}`,
} as const;

/**
 * The audiobook as a Spotify show. Visible links carry our own UTM tags;
 * Spotify's share-sheet params (`si=`, `utm_source=sfa`, …) are dropped so the
 * link doesn't carry a personal share id and attributes traffic to this site.
 */
export const SPOTIFY_SHOW_URL =
  "https://open.spotify.com/show/79f7UOjKYgn2nCKJuIblQo?utm_source=plaindharma&utm_medium=website&utm_campaign=home-book";

/**
 * The same show, tagged for /buy. It replaced the Audible listing (ASIN
 * B0HRLCRKY8), which is down. Put Audible back here when a human-read edition
 * is live: see docs/plans/narrators.md.
 */
export const SPOTIFY_BUY_URL = SPOTIFY_SHOW_URL.replace(
  "utm_campaign=home-book",
  "utm_campaign=buy"
);

/** ISBN-13 of the paperback, for structured data. */
export const PAPERBACK_ISBN = "9781891328398";
