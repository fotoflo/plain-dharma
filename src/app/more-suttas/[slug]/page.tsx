import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { OFF_PATH_SUTTAS, isMoreSuttaSlug } from "@/content/more";
import { MoreSuttaPageBody, moreSuttaMetadata } from "@/lib/more-sutta-page";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return OFF_PATH_SUTTAS.map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return isMoreSuttaSlug(slug) ? moreSuttaMetadata(slug) : {};
}

export default async function MoreSuttaPage({ params }: Props) {
  const { slug } = await params;
  if (!isMoreSuttaSlug(slug)) notFound();
  return <MoreSuttaPageBody slug={slug} />;
}
