/**
 * Sends a finished talk: ask the server for upload links, upload the files,
 * then say it's complete. Safe to retry. The server knows which files already
 * arrived, and the submission id is kept in the project between attempts.
 */

import {
  RELEASE_VERSION,
  submissionOf,
  type NarrationProject,
  type NarrationSection,
} from "@plain-dharma/content/narration";
import Constants from "expo-constants";
import { UploadType } from "expo-file-system";

import { getSupabase } from "@/lib/supabase";

import { recordingFile } from "./store";

export type Contact = { name: string; email: string; phone: string; credit: string };

export type SendFailure = "offline" | "full" | "limit" | "invalid";

export class SendError extends Error {
  constructor(readonly reason: SendFailure) {
    super(reason);
  }
}

type Prepared = { id: string; token: string; uploads: { name: string; url: string }[] };

async function call<T>(fn: string, body: unknown): Promise<T> {
  const sb = getSupabase();
  if (!sb) throw new SendError("offline");
  const { data, error } = await sb.functions.invoke(fn, { body: body as Record<string, unknown> });
  if (!error) return data as T;
  const status = (error as { context?: { status?: number } }).context?.status;
  if (status === 507) throw new SendError("full");
  if (status === 429) throw new SendError("limit");
  if (status === 400) throw new SendError("invalid");
  throw new SendError("offline");
}

export async function sendNarration(
  project: NarrationProject,
  script: NarrationSection[],
  contact: Contact,
  /** Called as soon as there is an id, so a retry can pick it up. */
  onSubmission: (s: { id: string; token: string }) => void,
  onProgress: (fraction: number) => void,
): Promise<void> {
  const { files, takes } = submissionOf(project, script);
  const prepared = await call<Prepared>("narration-submit", {
    ...project.submission,
    locale: project.locale,
    slug: project.slug,
    contact,
    release: RELEASE_VERSION,
    appVersion: Constants.expoConfig?.version ?? "",
    files,
    takes,
  });
  onSubmission({ id: prepared.id, token: prepared.token });

  const total = files.reduce((n, f) => n + f.bytes, 0) || 1;
  const waiting = new Set(prepared.uploads.map((u) => u.name));
  let sent = files.filter((f) => !waiting.has(f.name)).reduce((n, f) => n + f.bytes, 0);
  onProgress(sent / total);

  for (const { name, url } of prepared.uploads) {
    const base = sent;
    let status = 0;
    try {
      const res = await recordingFile(project, name).upload(url, {
        httpMethod: "PUT",
        uploadType: UploadType.BINARY_CONTENT,
        headers: { "content-type": "audio/mp4" },
        onProgress: (p) => onProgress(Math.min(1, (base + p.bytesSent) / total)),
      });
      status = res.status;
    } catch {
      throw new SendError("offline");
    }
    if (status < 200 || status > 299) throw new SendError("offline");
    sent = base + (files.find((f) => f.name === name)?.bytes ?? 0);
  }
  await call("narration-complete", { id: prepared.id, token: prepared.token });
}
