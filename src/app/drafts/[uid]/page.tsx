import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { draftUids, getDraft } from "@/lib/drafts";
import { DraftView } from "@/views/DraftView";

export const dynamicParams = false;

export const generateStaticParams = () => draftUids().map((uid) => ({ uid }));

export async function generateMetadata({ params }: { params: Promise<{ uid: string }> }): Promise<Metadata> {
  const draft = getDraft((await params).uid);
  return {
    title: draft ? `${draft.title} (AI draft, not reviewed)` : "AI draft",
    description: draft?.subtitle,
    robots: { index: false },
  };
}

export default async function Page({ params }: { params: Promise<{ uid: string }> }) {
  const draft = getDraft((await params).uid);
  if (!draft) notFound();
  return <DraftView draft={draft} />;
}
