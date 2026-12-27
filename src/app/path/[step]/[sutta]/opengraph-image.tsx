import { OG_SIZE, OG_CONTENT_TYPE } from "@/lib/og-card";
import { PATH_STEPS, isMoreSuttaSlug } from "@/content/more";
import { moreSuttaOgImage } from "@/lib/more-sutta-page";

export const alt = "The Eightfold Path — Plain Dharma";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return PATH_STEPS.flatMap((s) =>
    s.suttas.map((sutta) => ({ step: s.slug, sutta })),
  );
}

export default async function OgImage({
  params,
}: {
  params: Promise<{ step: string; sutta: string }>;
}) {
  const { sutta } = await params;
  return moreSuttaOgImage(isMoreSuttaSlug(sutta) ? sutta : null);
}
