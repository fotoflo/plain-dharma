/**
 * Where a narration lives on the phone:
 *   <document>/narration/<locale>/<slug>/project.json
 *   <document>/narration/<locale>/<slug>/<file>.m4a
 *   <document>/narration/<locale>/<slug>/text.json, for a sutta that isn't in the app
 * Only file names are stored: iOS moves the document folder on app updates, so
 * a saved absolute path would stop working.
 */

import type { Locale } from "@plain-dharma/content";
import { emptyProject, type NarrationProject } from "@plain-dharma/content/narration";
import { Directory, File, Paths } from "expo-file-system";

import type { SuttaText } from "@/ai-preview/suttaText";

function dir(locale: Locale, slug: string): Directory {
  return new Directory(Paths.document, "narration", locale, slug);
}

export function recordingFile(p: Pick<NarrationProject, "locale" | "slug">, name: string): File {
  return new File(dir(p.locale, p.slug), name);
}

export async function loadProject(locale: Locale, slug: string): Promise<NarrationProject> {
  let f = new File(dir(locale, slug), "project.json");
  if (!f.exists) f = new File(dir(locale, slug), "project.next.json");
  if (!f.exists) return emptyProject(locale, slug);
  const saved = JSON.parse(await f.text()) as NarrationProject;
  // A file that has gone missing takes its takes with it.
  const files = saved.files.filter((x) => recordingFile(saved, x.name).exists);
  const names = new Set(files.map((x) => x.name));
  return { ...saved, files, takes: saved.takes.filter((t) => names.has(t.file)) };
}

/** The words being read, so a reading can go on without a connection. */
export function keepText(slug: string, text: SuttaText): void {
  try {
    const d = dir("en", slug);
    d.create({ intermediates: true, idempotent: true });
    const f = new File(d, "text.json");
    if (!f.exists) f.create();
    f.write(JSON.stringify(text));
  } catch {
    // Then it needs a connection next time.
  }
}

export async function keptText(slug: string): Promise<SuttaText | null> {
  try {
    const f = new File(dir("en", slug), "text.json");
    return f.exists ? (JSON.parse(await f.text()) as SuttaText) : null;
  } catch {
    return null;
  }
}

export function saveProject(p: NarrationProject): void {
  const d = dir(p.locale, p.slug);
  d.create({ intermediates: true, idempotent: true });
  // Write beside, then swap in, so a crash can't leave half a project file.
  const next = new File(d, "project.next.json");
  if (next.exists) next.delete();
  next.create();
  next.write(JSON.stringify(p));
  next.moveSync(new File(d, "project.json"), { overwrite: true });
}

/** Move a finished recording out of the recorder's folder. Null if it's empty. */
export function adoptRecording(
  locale: Locale,
  slug: string,
  uri: string,
): { name: string; bytes: number } | null {
  const src = new File(uri);
  if (!src.exists || !src.size) return null;
  const d = dir(locale, slug);
  d.create({ intermediates: true, idempotent: true });
  const bytes = src.size;
  const name = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.m4a`;
  src.moveSync(new File(d, name));
  return { name, bytes };
}

export function discardRecording(uri: string | null): void {
  if (!uri) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // A leftover temp file is harmless.
  }
}

export function deleteProject(locale: Locale, slug: string): void {
  const d = dir(locale, slug);
  if (d.exists) d.delete();
}
