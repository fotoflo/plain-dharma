import type { MetadataRoute } from "next";
import { SUTTAS } from "@/content";
import { sourceSlugs } from "@plain-dharma/content/source";
import { getMoreSutta, getMoreSuttas, isMoreSuttaSlug, moreSuttaPath, PATH_STEPS } from "@plain-dharma/content/more";
import { talksAt, topicSlug, topicsIn } from "@plain-dharma/content/topics";
import { suttaMtime } from "@/lib/sutta-dates";
import { QUOTES } from "@/content/quotes";
import { GLOSSARY, glossarySlug } from "@plain-dharma/content/glossary";

const SITE_URL = "https://plaindharma.com";

/**
 * Sutta pages get their lastModified from the MDX source file mtime (via the
 * shared `suttaMtime` helper, also used by Article structured data) so search
 * engines see real change dates. Static pages use build time — they update
 * whenever the codebase rebuilds, which is close enough.
 *
 * Donation/thank-you routes are intentionally omitted (noindex anyway).
 *
 * ZH counterparts are included for every EN page except /download (Stripe
 * carve-out, EN-only) and /remix (asset hub, EN-only — the assets it links
 * cover both locales). ZH priorities are nudged 0.1 below their EN twin.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    // EN
    { url: `${SITE_URL}/`,         lastModified: now, changeFrequency: "monthly", priority: 1.0 },
    { url: `${SITE_URL}/read`,     lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/listen`,   lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    // EN-only: a question in Chinese finds nothing useful yet.
    { url: `${SITE_URL}/ask`,      lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/about`,    lastModified: now, changeFrequency: "yearly",  priority: 0.6 },
    // EN-only narrative page (screenshots + manuscript photos are of the English work)
    { url: `${SITE_URL}/how-it-was-made`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/author`,   lastModified: now, changeFrequency: "yearly",  priority: 0.5 },
    { url: `${SITE_URL}/glossary`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/download`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    // EN-only short link for emails and print: the Amazon editions.
    { url: `${SITE_URL}/buy`,      lastModified: now, changeFrequency: "yearly",  priority: 0.6 },
    // Every asset, incl. the Shorts (VideoObject markup) and reader testimonials
    { url: `${SITE_URL}/assets`,   lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    // EN-only pull quotes, each with a share graphic (see quotePages below)
    { url: `${SITE_URL}/quotes`,   lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/more-suttas`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/path`,     lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/remix`,    lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/print`,    lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/contribute`, lastModified: now, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE_URL}/privacy`,  lastModified: now, changeFrequency: "yearly",  priority: 0.3 },
    // ZH (no /zh/download — EN-only Stripe flow)
    { url: `${SITE_URL}/zh`,          lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/zh/read`,     lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/zh/listen`,   lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/zh/about`,    lastModified: now, changeFrequency: "yearly",  priority: 0.5 },
    { url: `${SITE_URL}/zh/glossary`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/zh/print`,    lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    // Thai exists for /print only — the URL handed to Thai copy shops.
    { url: `${SITE_URL}/th/print`,    lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/zh/contribute`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/zh/privacy`,  lastModified: now, changeFrequency: "yearly",  priority: 0.2 },
  ];

  const enSuttaPages: MetadataRoute.Sitemap = SUTTAS.map((slug) => ({
    url: `${SITE_URL}/${slug}`,
    lastModified: suttaMtime(slug, "en"),
    changeFrequency: "yearly" as const,
    priority: 0.8,
  }));

  const zhSuttaPages: MetadataRoute.Sitemap = SUTTAS.map((slug) => ({
    url: `${SITE_URL}/zh/${slug}`,
    lastModified: suttaMtime(slug, "zh"),
    changeFrequency: "yearly" as const,
    priority: 0.7,
  }));

  // Parallel Pāli ↔ plain-English source pages, for every sutta that has a
  // published alignment. Lower priority than the reading page they accompany.
  const sourcePages: MetadataRoute.Sitemap = sourceSlugs("en").map((slug) => ({
    url: `${SITE_URL}/${slug}/source`,
    lastModified: suttaMtime(slug, "en"),
    changeFrequency: "yearly" as const,
    priority: 0.6,
  }));

  const moreSuttaPages: MetadataRoute.Sitemap = getMoreSuttas().map((s) => ({
    url: `${SITE_URL}${moreSuttaPath(s.slug)}`,
    lastModified: new Date(s.updated),
    changeFrequency: "yearly" as const,
    priority: 0.7,
  }));

  // Eightfold Path steps that have a talk (matches /path/[step]).
  const pathStepPages: MetadataRoute.Sitemap = PATH_STEPS.filter(
    (s) => s.core || s.suttas.length > 0,
  ).map((s) => ({
    url: `${SITE_URL}/path/${s.slug}`,
    lastModified: now,
    changeFrequency: "yearly" as const,
    priority: 0.5,
  }));

  const quotePages: MetadataRoute.Sitemap = QUOTES.map((q) => ({
    url: `${SITE_URL}/quotes/${q.id}`,
    lastModified: isMoreSuttaSlug(q.sutta)
      ? new Date(getMoreSutta(q.sutta).updated)
      : suttaMtime(q.sutta, "en"),
    changeFrequency: "yearly" as const,
    priority: 0.5,
    // Image sitemap entry, so the quote graphic is found by Google Images.
    images: [
      `${SITE_URL}/quotes/${q.id}/buddha-quote.png`,
      `${SITE_URL}/quotes/${q.id}/buddha-quote-photo.png`,
    ],
  }));

  // Topics that at least two talks share. A page with one card is kept off search engines.
  const topicPages: MetadataRoute.Sitemap = topicsIn("en")
    .filter((topic) => talksAt("en", topicSlug(topic)).length > 1)
    .map((topic) => ({
      url: `${SITE_URL}/topics/${topicSlug(topic)}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    }));

  // One page per EN glossary term (/glossary/[term]).
  const glossaryPages: MetadataRoute.Sitemap = GLOSSARY.en.map((e) => ({
    url: `${SITE_URL}/glossary/${glossarySlug(e.term)}`,
    lastModified: now,
    changeFrequency: "yearly" as const,
    priority: 0.5,
  }));

  return [
    ...staticPages,
    ...enSuttaPages,
    ...zhSuttaPages,
    ...sourcePages,
    ...moreSuttaPages,
    ...pathStepPages,
    ...topicPages,
    ...quotePages,
    ...glossaryPages,
  ];
}
