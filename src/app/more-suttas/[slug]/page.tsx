import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MORE_SUTTAS, getMoreSutta, isMoreSuttaSlug } from "@/content/more";
import { MoreSuttaView } from "@/views/MoreSuttaView";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd, graph } from "@/lib/structured-data";
import { SITE_NAME, SITE_URL, altLanguages, ogBase } from "@/lib/og-meta";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return MORE_SUTTAS.map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isMoreSuttaSlug(slug)) return {};
  const { seoTitle: title, seoDescription: description } = getMoreSutta(slug);
  const url = `/more-suttas/${slug}`;
  return {
    title,
    description,
    alternates: altLanguages(url, { zh: false }),
    openGraph: { ...ogBase("en"), type: "article", url, title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function MoreSuttaPage({ params }: Props) {
  const { slug } = await params;
  if (!isMoreSuttaSlug(slug)) notFound();
  const jsonLd = graph([
    breadcrumbJsonLd([
      { name: SITE_NAME, url: `${SITE_URL}/` },
      { name: "More Suttas", url: `${SITE_URL}/more-suttas` },
      {
        name: getMoreSutta(slug).title,
        url: `${SITE_URL}/more-suttas/${slug}`,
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
