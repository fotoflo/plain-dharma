import { OG_SIZE, OG_CONTENT_TYPE } from "@/lib/og-card";
import { OFF_PATH_SUTTAS, isMoreSuttaSlug } from "@/content/more";
import { moreSuttaOgImage } from "@/lib/more-sutta-page";

export const alt = "More Suttas — Plain Dharma";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return OFF_PATH_SUTTAS.map((slug) => ({ slug }));
}

export default async function OgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return moreSuttaOgImage(isMoreSuttaSlug(slug) ? slug : null);
}
