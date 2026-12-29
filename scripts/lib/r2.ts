/**
 * Shared Cloudflare R2 client for the asset scripts (R2 speaks the S3 API).
 *
 * Two buckets:
 *   ASSETS_BUCKET   public media, served at https://assets.plaindharma.com
 *   ARCHIVE_BUCKET  private audio backups, never served
 *
 * Requires in .env.local: R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY — an R2 API
 * token with Object Read & Write on both buckets. The token can't create or
 * reconfigure buckets; see docs/architecture/asset-hosting.md for that setup.
 */

import {
  GetObjectCommand,
  ListObjectsV2Command,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { createHash } from "node:crypto";
import { extname } from "node:path";

// Not a secret: it only names the endpoint.
const ACCOUNT_ID = "bfec9b4484e94ec7915302f9b0fdbd09";

export const ASSETS_BUCKET = "plain-dharma-assets";
export const ARCHIVE_BUCKET = "plain-dharma-audio-archive";

export type VersionEntry = { v: string; bytes: number; key?: string };

let client: S3Client | undefined;

/** Created on first use, so offline paths (--dry-run) need no key. */
function r2(): S3Client {
  if (client) return client;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  if (!accessKeyId || !secretAccessKey) {
    throw new Error(
      "need R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY in .env.local. Create a key at:\n" +
        `  https://dash.cloudflare.com/${ACCOUNT_ID}/r2/api-tokens`
    );
  }
  client = new S3Client({
    region: "auto",
    endpoint: `https://${ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
  return client;
}

/** Upload one object, replacing any existing one at that key. */
export async function putObject(
  bucket: string,
  key: string,
  body: Buffer,
  type = contentType(key)
): Promise<void> {
  await r2().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: type,
      CacheControl: "max-age=3600",
    })
  );
}

/** An object's bytes, or null when it doesn't exist. Any other failure throws. */
export async function getObject(bucket: string, key: string): Promise<Buffer | null> {
  try {
    const res = await r2().send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!res.Body) throw new Error(`${key}: empty response`);
    return Buffer.from(await res.Body.transformToByteArray());
  } catch (err) {
    if (err instanceof NoSuchKey) return null;
    throw err;
  }
}

/** Every object key under a prefix (the whole bucket by default). */
export async function listKeys(bucket: string, prefix = ""): Promise<string[]> {
  const out: string[] = [];
  let token: string | undefined;
  do {
    const page = await r2().send(
      new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix, ContinuationToken: token })
    );
    for (const o of page.Contents ?? []) {
      if (o.Key && !o.Key.endsWith(".DS_Store")) out.push(o.Key);
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
  return out;
}

/** The short content hash used for `?v=` cache-busting. */
export function versionHash(buf: Buffer): string {
  return createHash("sha256").update(buf).digest("hex").slice(0, 8);
}

export function contentType(path: string): string {
  switch (extname(path).toLowerCase()) {
    case ".mp3":
      return "audio/mpeg";
    case ".m4b":
      return "audio/mp4";
    case ".mp4":
      return "video/mp4";
    case ".json":
      return "application/json";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".pdf":
      return "application/pdf";
    case ".epub":
      return "application/epub+zip";
    case ".zip":
      return "application/zip";
    case ".mdx":
    case ".md":
      return "text/markdown; charset=utf-8";
    default:
      return "application/octet-stream";
  }
}

/**
 * ASCII bucket key for a path. Some zh narration files keep Chinese names (e.g.
 * `02-同一把火，烧遍一切.mp3`); any segment that isn't ASCII-safe becomes a
 * deterministic `<sha1>.<ext>`. Supabase required this. R2 doesn't, but the
 * objects were copied under the same keys, so the rule must not change. assetUrl
 * maps the original path to this key via the version map's `key`.
 */
export function bucketKeyFor(relKey: string): string {
  return relKey
    .split("/")
    .map((seg) => {
      if (/^[A-Za-z0-9._-]+$/.test(seg)) return seg;
      const dot = seg.lastIndexOf(".");
      const ext = dot >= 0 && /^\.[A-Za-z0-9]+$/.test(seg.slice(dot)) ? seg.slice(dot) : "";
      return createHash("sha1").update(seg).digest("hex").slice(0, 16) + ext;
    })
    .join("/");
}
