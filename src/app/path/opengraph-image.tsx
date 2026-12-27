import {
  renderOgCard,
  publicImageDataUrl,
  OG_SIZE,
  OG_CONTENT_TYPE,
} from "@/lib/og-card";

export const alt = "The Eightfold Path — Plain Dharma";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function OgImage() {
  return renderOgCard({
    eyebrow: "Plain Dharma",
    title: "The Eightfold Path",
    tagline: "A talk for each step.",
    illustrationDataUrl: await publicImageDataUrl(
      "/illustrations/first-talk.png",
    ),
  });
}
