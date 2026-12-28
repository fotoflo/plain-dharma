/**
 * Back up the recorded narration (public/audio/**) to Cloudflare R2.
 *
 * Why: regenerating audio overwrites public/audio/<locale>/ in place. This
 * archives the current mp3s + manifests to a private R2 bucket first, so
 * the old voice/takes are recoverable independently of git history.
 *
 * Requires R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY in .env.local (see scripts/lib/r2.ts).
 *
 * Run:
 *   node --env-file=.env.local --import tsx scripts/backup-audio-to-supabase.ts
 *   # optional first arg = archive prefix (defaults to today's date)
 *   node --env-file=.env.local --import tsx scripts/backup-audio-to-supabase.ts 2026-05-30-pre-regen
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { ARCHIVE_BUCKET as BUCKET, putObject } from "./lib/r2";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const AUDIO_DIR = join(ROOT, "public", "audio");

const prefix = process.argv.slice(2).find((a) => !a.startsWith("--")) ??
  new Date().toISOString().slice(0, 10);

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (entry.isFile() && entry.name !== ".DS_Store") yield full;
  }
}

async function main(): Promise<void> {
  const files = [...walk(AUDIO_DIR)];
  if (files.length === 0) {
    console.error(`No files under ${AUDIO_DIR}`);
    process.exit(1);
  }

  let uploaded = 0;
  let bytes = 0;
  for (const file of files) {
    const rel = relative(AUDIO_DIR, file).split(/[\\/]/).join("/");
    const dest = `${prefix}/${rel}`;
    const buf = readFileSync(file);
    await putObject(BUCKET, dest, buf);
    uploaded += 1;
    bytes += statSync(file).size;
    if (uploaded % 20 === 0) console.log(`  …${uploaded}/${files.length}`);
  }

  console.log(
    `[backup] uploaded ${uploaded} files (${(bytes / 1e6).toFixed(1)} MB) ` +
      `to ${BUCKET}/${prefix}/`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
