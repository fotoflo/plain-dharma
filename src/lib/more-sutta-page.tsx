// Shared by the two routes that render a "more" sutta: /more-suttas/[slug] and
// /path/[step]/[sutta]. Each sutta lives at exactly one of them (moreSuttaPath).
import type { Metadata } from "next";
import {
  getMoreSutta,
  getPathStep,
  moreSuttaPath,
  type MoreSuttaSlug,
} from "@/content/more";
import { MoreSuttaView } from "@/views/MoreSuttaView";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd, graph } from "@/lib/structured-data";
import { SITE_NAME, SITE_URL, altLanguages, ogBase } from "@/lib/og-meta";
import { publicImageDataUrl, renderOgCard } from "@/lib/og-card";

export function moreSuttaMetadata(slug: MoreSuttaSlug): Metadata {
  const { seoTitle: title, seoDescription: description } = getMoreSutta(slug);
  const url = moreSuttaPath(slug);
  return {
    title,
    description,
    alternates: altLanguages(url, { zh: false }),
    openGraph: { ...ogBase("en"), type: "article", url, title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export function MoreSuttaPageBody({ slug }: { slug: MoreSuttaSlug }) {
  const step = getPathStep(slug);
  const parents = step
    ? [
        { name: "The Eightfold Path", url: `${SITE_URL}/path` },
        { name: step.title, url: `${SITE_URL}/path/${step.slug}` },
      ]
    : [{ name: "More Suttas", url: `${SITE_URL}/more-suttas` }];
  const jsonLd = graph([
    breadcrumbJsonLd([
      { name: SITE_NAME, url: `${SITE_URL}/` },
      ...parents,
      {
        name: getMoreSutta(slug).title,
        url: `${SITE_URL}${moreSuttaPath(slug)}`,
      },
    ]),
  ]);
  return (
    <>
      <JsonLd data={jsonLd} />
      <MoreSuttaView slug={slug} />
    </>
  );
}

export async function moreSuttaOgImage(slug: MoreSuttaSlug | null) {
  const meta = slug ? getMoreSutta(slug) : null;
  return renderOgCard({
    eyebrow: meta?.paliName ?? "Plain Dharma",
    title: meta?.title ?? "More Suttas",
    tagline: meta?.subtitle,
    illustrationDataUrl: await publicImageDataUrl(
      "/illustrations/first-talk.png",
    ),
  });
}
