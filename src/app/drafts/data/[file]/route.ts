import { DRAFT_STATUS, draftUids, getDraft } from "@/lib/drafts";

export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => draftUids().map((uid) => ({ file: `${uid}.json` }));

/** One draft for the app: our wording only. The Pāli and Sujato are on the web page. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const uid = (await params).file.replace(/\.json$/, "");
  const draft = getDraft(uid);
  if (!draft) return new Response("Not found", { status: 404 });
  return Response.json({
    status: DRAFT_STATUS,
    uid: draft.uid,
    title: draft.title,
    subtitle: draft.subtitle,
    paliName: draft.paliName,
    category: draft.category,
    tags: draft.tags,
    credits: draft.credits,
    passages: draft.passages.map(({ heading, en }) => ({ heading, en })),
  });
}
