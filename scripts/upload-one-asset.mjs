// Surgically upload ONE file to the public R2 bucket and patch its entry in
// packages/content/asset-version.json — unlike upload-assets, this never
// rewrites the rest of the version map, so a partial local public/ tree
// (heavy assets live offsite) can't clobber entries for files not on disk.
//   node --env-file=.env.local --import tsx scripts/upload-one-asset.mjs downloads/plain-dharma.epub
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { ASSETS_BUCKET, putObject, versionHash } from "./lib/r2.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const VERSION_MAP = join(ROOT, "packages", "content", "asset-version.json");

const rel = process.argv[2];
if (!rel) {
  console.error("usage: upload-one-asset.mjs <path relative to public/>");
  process.exit(1);
}
const file = join(ROOT, "public", rel);

const buf = readFileSync(file);
await putObject(ASSETS_BUCKET, rel, buf);

const map = JSON.parse(readFileSync(VERSION_MAP, "utf8"));
map[rel] = {
  v: versionHash(buf),
  bytes: statSync(file).size,
};
writeFileSync(VERSION_MAP, JSON.stringify(map, null, 2) + "\n");
console.log(`uploaded ${rel} (${buf.length} bytes), version ${map[rel].v} ✓`);
