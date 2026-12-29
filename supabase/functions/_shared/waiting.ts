// "Your answer is ready": for readers who left the app before Ask had finished.
//
// The app makes a random ticket for each question. If the reader allows notifications, `ask-answer`
// keeps a hash of the ticket with the phone's push address. When the answer comes and the app
// hasn't said it has it, the answer is kept under the ticket and the phone is told. The message says
// only that there is an answer. Expo's push service passes it to Apple.

import { admin, json, sha256 } from "./server.ts";

/** How long the app has to say it got the answer. */
const GRACE_MS = 3000;
/** More rows than this and no more are taken: anyone can call `ask-answer`. */
const MOST = 5000;

const TICKET = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const PHONE = /^ExponentPushToken\[[A-Za-z0-9_-]{10,60}\]$/;

export const ticketIn = (v: unknown): string | null => typeof v === "string" && TICKET.test(v) ? v : null;

/** Runs after `ask` has replied, and never throws. */
export async function keepFor(ticket: string, reply: Response): Promise<void> {
  try {
    const id = await sha256(ticket), db = admin();
    await new Promise((done) => setTimeout(done, GRACE_MS));
    if (reply.status !== 200) {
      await db.from("ask_waiting").delete().eq("ticket", id);
      return;
    }
    // Nothing to update if the app has its answer, or the reader said no to notifications.
    const { data, error } = await db.from("ask_waiting").update({ answer: await reply.json() })
      .eq("ticket", id).select("phone").maybeSingle();
    if (error) throw error;
    if (!data?.phone) return;
    await db.from("ask_waiting").update({ phone: null }).eq("ticket", id);
    const res = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        to: data.phone,
        title: "Plain Dharma",
        body: "Your answer is ready.",
        sound: "default",
        ttl: 12 * 3600,
        data: { answer: true },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const sent = await res.json().catch(() => null);
    if (sent?.data?.status !== "ok") console.error("push not sent:", res.status, sent?.data?.details?.error ?? "");
  } catch (err) {
    console.error("keepFor", (err as Error).name);
  }
}

/** The `ask-answer` function: { ticket, phone } to be told, { ticket } to collect, { ticket, done } when it isn't needed. */
export async function waiting(req: Request): Promise<Response> {
  const body = await req.json().catch(() => null);
  const ticket = ticketIn(body?.ticket);
  if (!ticket) return json({ error: "No ticket" }, 400);
  const id = await sha256(ticket), db = admin();

  if (body.phone !== undefined) {
    if (typeof body.phone !== "string" || !PHONE.test(body.phone)) return json({ error: "No phone" }, 400);
    const { count, error } = await db.from("ask_waiting").select("ticket", { count: "exact", head: true });
    if (error) throw error;
    if ((count ?? 0) >= MOST) return json({ error: "Too many" }, 429);
    const { error: failed } = await db.from("ask_waiting").insert({ ticket: id, phone: body.phone });
    return failed ? json({ error: "Not saved" }, 409) : json({ ok: true });
  }
  if (body.done === true) {
    const { error } = await db.from("ask_waiting").delete().eq("ticket", id);
    if (error) throw error;
    return json({ ok: true });
  }
  const { data, error } = await db.from("ask_waiting").select("answer").eq("ticket", id).maybeSingle();
  if (error) throw error;
  if (!data) return json({ error: "Nothing here" }, 404);
  if (!data.answer) return json({ waiting: true });
  const { error: undeleted } = await db.from("ask_waiting").delete().eq("ticket", id);
  if (undeleted) throw undeleted;
  return json(data.answer);
}
