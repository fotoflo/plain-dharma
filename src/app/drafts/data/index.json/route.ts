import { DRAFT_STATUS, getDraftSummaries } from "@/lib/drafts";

export const dynamic = "force-static";

/** The list the app browses and searches: every draft without its text. */
export function GET() {
  return Response.json({ status: DRAFT_STATUS, drafts: getDraftSummaries() });
}
