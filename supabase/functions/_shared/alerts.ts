// The words of the Slack alerts for new accounts and donations, and Stripe's signature. Plain code with no network,
// so it can be tested on its own. The channel has more than one reader: no names or addresses in a message.

const TEST = "🧪 Test, not a reader. ";

export const accountText = (accounts: number | null, test: boolean) =>
  `🌱 ${test ? TEST : ""}New account on Plain Dharma.${accounts ? ` ${accounts.toLocaleString("en-US")} in all.` : ""}`;

const FILES: Record<string, string> = { pdf: "the PDF", m4b: "the audiobook" };

export type Session = {
  id: string; object: string; livemode: boolean; payment_status: string; amount_total: number | null; currency: string | null;
  payment_intent: string | null; metadata: Record<string, string> | null; customer_details: { email: string | null } | null;
};

export function donationText(s: Session, test: boolean): string {
  const amount = new Intl.NumberFormat("en-US", { style: "currency", currency: (s.currency ?? "usd").toUpperCase() }).format((s.amount_total ?? 0) / 100);
  const file = FILES[s.metadata?.file ?? ""];
  const link = /^pi_\w+$/.test(s.payment_intent ?? "")
    ? ` <https://dashboard.stripe.com/${s.livemode ? "" : "test/"}payments/${s.payment_intent}|Open in Stripe>` : "";
  return `💛 ${test || !s.livemode ? TEST : ""}Donation to Plain Dharma: ${amount}${file ? `, with ${file}` : ""}.${link}`;
}

/**
 * The paid donation in a Stripe event, or null. The Stripe account can take payments for other things too, so only a
 * checkout that /api/checkout marked as ours counts. A slow payment method pays after the checkout completes.
 */
export function donationIn(event: { type?: string; data?: { object?: Session } }): Session | null {
  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") return null;
  const s = event.data?.object;
  return s?.object === "checkout.session" && s.payment_status === "paid" && s.metadata?.app === "plain_dharma" ? s : null;
}

/** An address without its +tag, to tell Alex's own and the app reviewer's accounts from a reader's. */
const plain = (email: string) => email.trim().toLowerCase().replace(/\+[^@]*@/, "@");
export const isOurs = (email: string | null | undefined, owner: string) =>
  !!email && ([plain(owner), "plaindharma@gmail.com"].includes(plain(email)) || /@(plaindharma\.com|example\.(com|org|net))$/.test(plain(email)));

/** Stripe's signature over the body as it arrived, at most five minutes old. https://docs.stripe.com/webhooks/signature */
export async function signedByStripe(body: string, header: string | null, secret: string, now = Date.now()): Promise<boolean> {
  const parts = (header ?? "").split(",").map((p) => p.split("=", 2));
  const time = parts.find(([k]) => k === "t")?.[1] ?? "";
  if (!/^\d+$/.test(time) || Math.abs(now / 1000 - Number(time)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const signed = new TextEncoder().encode(`${time}.${body}`);
  for (const [k, v] of parts) {
    if (k !== "v1" || !/^[0-9a-f]{64}$/.test(v ?? "")) continue;
    const signature = Uint8Array.from(v.match(/../g)!, (h) => parseInt(h, 16));
    if (await crypto.subtle.verify("HMAC", key, signature, signed)) return true;
  }
  return false;
}
