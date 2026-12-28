// Puts a sutta back together from its rows in `sutta_passages`, which between them hold all
// of its text. No network here, so scripts can run the same code.

export type TextRow = { id: string; title: string; source: "published" | "sujato"; body: string };
export type SuttaText = { uid: string; title: string; source: TextRow["source"]; paragraphs: string[] };

/** "mn1", "an1.1-10", "thag6.12". */
export const isUid = (v: unknown): v is string => typeof v === "string" && /^[a-z]{2,8}\d[\d.-]{0,20}$/.test(v);

const plain = (t: string) => t.replace(/<[^>]*>/g, "").replace(/[*_]/g, "").replace(/\s+/g, " ").trim();

export function suttaText(uid: string, rows: TextRow[]): SuttaText | null {
  if (!rows.length) return null;
  // The ids are the first segment of each row, so they count up: mn1:2.1, mn1:10.1.
  const inOrder = [...rows].sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
  return {
    uid,
    title: rows[0].title,
    source: rows[0].source,
    paragraphs: inOrder.flatMap((r) => r.body.split(/\n\s*\n/).map(plain).filter(Boolean)),
  };
}
