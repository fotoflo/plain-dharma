import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export const BUCKET = "narrations";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

export function admin(): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
}

/** POST only, and never a stack trace to the caller. */
export function serve(handler: (req: Request) => Promise<Response>): void {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
    try {
      return await handler(req);
    } catch (err) {
      console.error(err);
      return json({ error: "Something went wrong" }, 500);
    }
  });
}

export async function sha256(text: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function usage(db: SupabaseClient): Promise<{ bucket: string; bytes: number }[]> {
  const { data, error } = await db.rpc("storage_usage");
  if (error) throw error;
  return (data as { bucket: string; bytes: number | string }[]).map((r) => ({
    bucket: r.bucket,
    bytes: Number(r.bytes),
  }));
}

export async function storedFiles(db: SupabaseClient, id: string) {
  const { data, error } = await db.storage.from(BUCKET).list(id, { limit: 200 });
  if (error) throw error;
  return data.map((o) => ({ name: o.name, size: Number(o.metadata?.size ?? -1) }));
}

export const OWNER = () => Deno.env.get("CONTACT_TO_EMAIL") ?? "fotoflo@gmail.com";

export async function email(to: "owner" | string, subject: string, text: string, replyTo?: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) throw new Error("RESEND_API_KEY is not set");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Plain Dharma <hello@plaindharma.com>",
      to: [to === "owner" ? OWNER() : to],
      ...(replyTo ? { reply_to: replyTo } : {}),
      subject,
      text,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

/** Optional: only if a Slack incoming webhook has been set. Never throws; says if it got there. */
export async function slack(text: string): Promise<boolean> {
  const url = Deno.env.get("SLACK_WEBHOOK_URL");
  if (!url) return false;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("slack", res.status);
    return res.ok;
  } catch (err) {
    console.error("slack", (err as Error).name);
    return false;
  }
}

/**
 * Tell Alex about a finished reading, then thank the narrator. `notified_at` is
 * set only once Alex's email is accepted; storage-watch retries the rest daily.
 */
export async function announce(db: SupabaseClient, id: string): Promise<void> {
  const { data: n, error } = await db.from("narrations").select("*").eq("id", id).single();
  if (error) throw error;
  if (n.notified_at) return;
  const paths = (n.files as { name: string }[]).map((f) => `${id}/${f.name}`);
  const { data: links, error: linkErr } = await db.storage
    .from(BUCKET)
    .createSignedUrls(paths, 7 * 24 * 3600);
  if (linkErr) throw linkErr;
  const ms = (n.takes as { startMs: number; endMs: number }[]).reduce((t, x) => t + x.endMs - x.startMs, 0);
  const length = `${Math.floor(ms / 60000)}:${String(Math.round((ms % 60000) / 1000)).padStart(2, "0")}`;
  const what = `${n.slug} (${n.locale})`;

  await email(
    "owner",
    `New reading: ${n.name}, ${what}`,
    [
      `${n.name} has narrated ${what}. ${length} long.`,
      "",
      `Email: ${n.email}`,
      `Phone: ${n.phone ?? "not given"}`,
      `Credit as: ${n.credit}`,
      `Id: ${id}`,
      "",
      "Listen (links work for 7 days). Each file is one recording session, so it can include stumbles that were read again:",
      ...links.map((l, i) => `${i + 1}. ${l.signedUrl}`),
      "",
      "Nobody else can hear it until you approve it. Reply to this email to write to them.",
    ].join("\n"),
    n.email,
  );
  await db.from("narrations").update({ notified_at: new Date().toISOString() }).eq("id", id);
  await slack(`New reading on Plain Dharma: ${n.name}, ${what}, ${length}. Links are in your email.`);
  await email(
    n.email,
    n.locale === "zh" ? "我们收到你的朗读了" : "We have your reading",
    n.locale === "zh"
      ? `${n.name}，你好：\n\n谢谢你的朗读，我们已经收到了。Alex 会从头到尾听一遍，然后写信给你。在他确认之前，别人听不到这份录音。\n\n如果你改变主意，发布之前随时可以回复这封邮件，我们会删除录音。\n\nPlain Dharma\nhttps://plaindharma.com`
      : `Hello ${n.name},\n\nThank you. Your reading arrived safely. Alex will listen to all of it and write to you, and nobody else can hear it before then.\n\nIf you change your mind before it's published, reply to this email and we'll delete it.\n\nPlain Dharma\nhttps://plaindharma.com`,
  ).catch((err) => console.error("receipt", err));
}
