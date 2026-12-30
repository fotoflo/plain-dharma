import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { draftCategories, getDraftSummaries } from "@/lib/drafts";
import { DraftCategoryView } from "@/views/DraftsView";

export const dynamicParams = false;

export const generateStaticParams = () => draftCategories().map((c) => ({ category: c.slug }));

const find = async (params: Promise<{ category: string }>) => {
  const { category } = await params;
  return draftCategories().find((c) => c.slug === category);
};

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const c = await find(params);
  return { title: c ? `AI drafts: ${c.category}` : "AI drafts", robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ category: string }> }) {
  const c = await find(params);
  if (!c) notFound();
  const drafts = getDraftSummaries().filter((d) => d.category === c.category);
  return <DraftCategoryView category={c.category} drafts={drafts} />;
}
