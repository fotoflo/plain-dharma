/**
 * Whether the page last moved by itself, to follow the narration, or by the reader's hand.
 * A talk that scrolled past while it was being heard hasn't been read.
 */

let following = false;

export const isFollowing = () => following;

/** Moves the page to a section, unless the reader is in the middle of selecting text. */
export function followTo(el: HTMLElement) {
  if (!window.getSelection()?.isCollapsed) return;
  following = true;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
}

const byHand = () => {
  following = false;
};

if (typeof window !== "undefined") {
  for (const type of ["wheel", "touchmove", "keydown", "pointerdown"]) {
    window.addEventListener(type, byHand, { passive: true, capture: true });
  }
}
