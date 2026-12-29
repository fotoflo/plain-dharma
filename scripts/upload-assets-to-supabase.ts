/**
 * Upload the heavy binary assets to the public Cloudflare R2 bucket
 * (`plain-dharma-assets`) and write the version map the site reads at build time.
 *
 * Why: the mp3s, illustrations, and download bundles used to live in git and be
 * served from Vercel /public. Regenerating audio re-committed fresh blobs, so
 * .git ballooned. They now live in object storage + CDN; this script publishes
 * them and records a content hash + byte size per file in
 * packages/content/asset-version.json (committed, tiny). assetUrl() in
 * packages/content/assets.ts builds CDN URLs from that map.
 *
 * What's uploaded (mirrors the bucket layout assetUrl expects):
 *   audio/<locale>/<slug>/<file>.mp3  + fast/<file>.mp3  + manifest.json
 *     (the candidates/ TTS working takes are skipped)
 *   illustrations/<file>.png          + originals.zip
 *   downloads/<file>                   (m4b, pdf, epub, jpg covers, *.zip)
 *
 * Requires R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY in .env.local (upload only;
 * reading the public files needs no key). See scripts/lib/r2.ts.
 *
 * Run (after `pnpm build-remix-assets` so the zips exist):
 *   pnpm upload-assets
 *
 * Upload just one folder (the rest of the bucket and map are left as they are):
 *   pnpm upload-assets --only downloads/shorts/
 *   pnpm upload-assets --only audio/en/how-to-decide/,downloads/plain-dharma.m4b   (comma-separated)
 */

import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import {
  ASSETS_BUCKET as BUCKET,
  bucketKeyFor,
  contentType,
  putObject,
  versionHash,
  type VersionEntry,
} from "./lib/r2";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_DIR = join(ROOT, "public");
const VERSION_MAP_PATH = join(
  ROOT,
  "packages",
  "content",
  "asset-version.json"
);

/** Recursively yield files under `dir`, skipping any `candidates/` subtree and .DS_Store. */
function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name === "candidates") continue;
      yield* walk(join(dir, entry.name));
    } else if (entry.isFile() && entry.name !== ".DS_Store") {
      yield join(dir, entry.name);
    }
  }
}

/**
 * Collect the absolute paths to upload. Mirrors the bucket key 1:1 with the
 * file's path relative to public/, so public/audio/en/x.mp3 → audio/en/x.mp3.
 * The whole of audio/ (mp3s + manifests, minus candidates/) and downloads/
 * (book files, zips, AND text/*.mdx) is uploaded so the bucket is a complete
 * mirror — the next.config /downloads redirect can then send any legacy path to
 * the CDN without a hole. Illustrations: PNGs + originals.zip (skip _backup/).
 */
function collect(): string[] {
  const out: string[] = [];

  const audioDir = join(PUBLIC_DIR, "audio");
  if (existsSync(audioDir)) out.push(...walk(audioDir));

  const dlDir = join(PUBLIC_DIR, "downloads");
  if (existsSync(dlDir)) out.push(...walk(dlDir));

  const illDir = join(PUBLIC_DIR, "illustrations");
  if (existsSync(illDir)) {
    for (const f of readdirSync(illDir, { withFileTypes: true })) {
      if (!f.isFile()) continue; // skips _backup/
      if (f.name.endsWith(".png") || f.name === "originals.zip") {
        out.push(join(illDir, f.name));
      }
    }
  }
  return out;
}

async function main(): Promise<void> {
  // --only <prefix>[,<prefix>…]: upload just the files under those bucket paths, so publishing a
  // new folder (say downloads/shorts/) doesn't re-push every local file, some of
  // which may be older than what's already in the bucket.
  const onlyAt = process.argv.indexOf("--only");
  const only = onlyAt > -1 ? process.argv[onlyAt + 1].split(",").filter(Boolean) : undefined;
  const files = collect().filter(
    (f) => !only || only.some((p) => relative(PUBLIC_DIR, f).split(/[\\/]/).join("/").startsWith(p))
  );
  if (files.length === 0) {
    console.error("No assets found under public/ — nothing to upload.");
    process.exit(1);
  }

  // Start from the EXISTING map and overwrite what we upload — never rebuild it
  // from scratch.
  //
  // The map describes the BUCKET, not the local disk, and the two diverged once
  // the heavy media moved offsite: `public/audio/zh/**` no longer exists here,
  // so a from-scratch rebuild silently dropped every zh entry. ASCII-named
  // tracks limped along on assetUrl's un-versioned fallback, but the Chinese-
  // named ones are stored under hashed ASCII bucket keys and the `key` mapping
  // lives only in the map — they 400'd on the site and in the app until
  // `pnpm sync-version-map` restored them. Same hazard for anything uploaded
  // from outside public/ (`archive/`, `audio-masters/`).
  //
  // Entries for genuinely deleted objects are pruned by
  // `pnpm sync-version-map --prune`, which checks the bucket first.
  const existing: Record<string, VersionEntry> =
    existsSync(VERSION_MAP_PATH)
      ? JSON.parse(readFileSync(VERSION_MAP_PATH, "utf8"))
      : {};
  const versionMap: Record<string, VersionEntry> = { ...existing };
  const carried = Object.keys(versionMap).length;
  let uploaded = 0;
  let bytes = 0;

  for (const file of files) {
    // `path` is the original relative path (the key callers pass to assetUrl,
    // possibly containing Chinese). `bucketKey` is the ASCII key it is
    // stored under — equal to `path` for ASCII files.
    const path = relative(PUBLIC_DIR, file).split(/[\\/]/).join("/");
    const bucketKey = bucketKeyFor(path);
    const buf = readFileSync(file);
    await putObject(BUCKET, bucketKey, buf, contentType(file));
    versionMap[path] = {
      v: versionHash(buf),
      bytes: statSync(file).size,
      ...(bucketKey !== path ? { key: bucketKey } : {}),
    };
    uploaded += 1;
    bytes += buf.length;
    if (uploaded % 25 === 0) console.log(`  …${uploaded}/${files.length}`);
  }

  // Sort keys so the committed map has a stable, reviewable diff.
  const sorted = Object.fromEntries(
    Object.keys(versionMap)
      .sort()
      .map((k) => [k, versionMap[k]])
  );
  writeFileSync(VERSION_MAP_PATH, JSON.stringify(sorted, null, 2) + "\n");

  console.log(
    `[assets] uploaded ${uploaded} files (${(bytes / 1e6).toFixed(1)} MB) ` +
      `to public bucket "${BUCKET}"`
  );
  console.log(
    `[assets] wrote ${relative(ROOT, VERSION_MAP_PATH)} ` +
      `(${uploaded} uploaded` +
      (carried ? `, ${carried} pre-existing entries preserved` : "") +
      `)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
