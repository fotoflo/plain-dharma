/**
 * Upload ONLY the per-sutta audio manifest.json files to the CDN and surgically
 * update their entries in asset-version.json — for manifest-only changes (e.g.
 * relabeling chapters) where re-running the full `upload-assets` would be wasteful
 * (143 MB) AND risky (it rebuilds the whole version map from local files, which
 * can drop entries for assets not present locally, e.g. another agent's work).
 *
 * This reads the current asset-version.json, replaces only the manifest keys with
 * fresh hashes (so assetUrl's ?v= changes and clients refetch), and leaves every
 * other entry untouched. Uses the same hash and bucket as
 * upload-assets-to-supabase.ts, and the same R2 key (see scripts/lib/r2.ts).
 *
 * Run: node --env-file=.env.local --import tsx scripts/upload-manifests.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { SUTTAS, SUPPORTED_LOCALES } from "@plain-dharma/content";

import { ASSETS_BUCKET, putObject, versionHash, type VersionEntry } from "./lib/r2";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const VERSION_MAP_PATH = join(ROOT, "packages", "content", "asset-version.json");

async function main(): Promise<void> {
  const map = JSON.parse(readFileSync(VERSION_MAP_PATH, "utf8")) as Record<
    string,
    VersionEntry
  >;

  let n = 0;
  for (const locale of SUPPORTED_LOCALES) {
    for (const slug of SUTTAS) {
      const rel = `audio/${locale}/${slug}/manifest.json`;
      const file = join(ROOT, "public", rel);
      if (!existsSync(file)) continue;
      const buf = readFileSync(file);
      await putObject(ASSETS_BUCKET, rel, buf);
      // Preserve any existing `key` field; only refresh v + bytes.
      map[rel] = {
        ...map[rel],
        v: versionHash(buf),
        bytes: buf.length,
      };
      n += 1;
      console.log(`  ✓ ${rel}`);
    }
  }

  const sorted = Object.fromEntries(
    Object.keys(map)
      .sort()
      .map((k) => [k, map[k]])
  );
  writeFileSync(VERSION_MAP_PATH, JSON.stringify(sorted, null, 2) + "\n");
  console.log(
    `[manifests] uploaded ${n} manifest(s); asset-version.json refreshed (surgical).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
