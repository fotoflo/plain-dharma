import {
  renderOgCard,
  publicImageDataUrl,
  OG_SIZE,
  OG_CONTENT_TYPE,
} from "@/lib/og-card";
import { MORE_SUTTAS, getMoreSutta, isMoreSuttaSlug } from "@/content/more";

export const alt = "More Suttas — Plain Dharma";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return MORE_SUTTAS.map((slug) => ({ slug }));
}

export default async function OgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const meta = isMoreSuttaSlug(slug) ? getMoreSutta(slug) : null;
  return renderOgCard({
    eyebrow: meta?.paliName ?? "Plain Dharma",
    title: meta?.title ?? "More Suttas",
    tagline: meta?.subtitle,
    illustrationDataUrl: await publicImageDataUrl(
      "/illustrations/first-talk.png",
    ),
  });
}
