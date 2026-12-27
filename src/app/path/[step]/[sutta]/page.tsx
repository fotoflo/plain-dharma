import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PATH_STEPS, isMoreSuttaSlug } from "@/content/more";
import { MoreSuttaPageBody, moreSuttaMetadata } from "@/lib/more-sutta-page";

type Props = { params: Promise<{ step: string; sutta: string }> };

export function generateStaticParams() {
  return PATH_STEPS.flatMap((s) =>
    s.suttas.map((sutta) => ({ step: s.slug, sutta })),
  );
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sutta } = await params;
  return isMoreSuttaSlug(sutta) ? moreSuttaMetadata(sutta) : {};
}

export default async function PathSuttaPage({ params }: Props) {
  const { sutta } = await params;
  if (!isMoreSuttaSlug(sutta)) notFound();
  return <MoreSuttaPageBody slug={sutta} />;
}
