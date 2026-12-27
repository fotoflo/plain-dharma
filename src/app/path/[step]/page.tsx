import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PATH_STEPS } from "@/content/more";
import { PathStepView } from "@/views/PathView";
import { altLanguages, ogBase } from "@/lib/og-meta";

type Props = { params: Promise<{ step: string }> };

const findStep = (slug: string) => PATH_STEPS.find((s) => s.slug === slug);

// A step gets a page once it has a talk.
export function generateStaticParams() {
  return PATH_STEPS.filter((s) => s.core || s.suttas.length > 0).map((s) => ({
    step: s.slug,
  }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const step = findStep((await params).step);
  if (!step) return {};
  const title = `${step.name}: ${step.title}`;
  const description = `${step.name} (${step.pali}), step ${step.number} of the Buddha's Eightfold Path, with a talk about it in plain modern English.`;
  const url = `/path/${step.slug}`;
  return {
    title,
    description,
    alternates: altLanguages(url, { zh: false }),
    openGraph: { ...ogBase("en"), type: "website", url, title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PathStepPage({ params }: Props) {
  const step = findStep((await params).step);
  if (!step) notFound();
  return <PathStepView step={step} />;
}
