// Decides whether a purchase counts, and what it gives. No Deno settings and no database in
// here, so purchases.test.ts can run it with its own certificates and products.

import { BUNDLE, Refused, signedByApple } from "./apple.ts";
import type { Gives } from "./products.ts";

export type Row = {
  transaction_id: string;
  product: string;
  what: Exclude<Gives["what"], "supporter">;
  amount: number;
  talk: string | null;
  buyer: string;
  environment: string;
  bought_at: string;
};

export type Rules = {
  products: Record<string, Gives>;
  /** Which of Apple's environments count. */
  environments: string[];
  root?: string;
};

/**
 * PURCHASE_ENVIRONMENTS, or Production only. Purchases in TestFlight and in App Review are
 * "Sandbox": nobody pays for them. Ones made in Xcode aren't signed by Apple and never count.
 */
export const environments = (setting?: string): string[] =>
  (setting ?? "Production").split(",").map((e) => e.trim()).filter((e) => e === "Production" || e === "Sandbox");

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const TALK = /^[a-z0-9][a-z0-9.-]{0,59}$/;

/** What to write down for this purchase, or it throws Refused. `hash` hides the buyer's id. */
export async function check(
  { transaction, buyer, talk }: { transaction?: unknown; buyer?: unknown; talk?: unknown },
  rules: Rules,
  hash: (text: string) => Promise<string>,
): Promise<Row> {
  if (typeof transaction !== "string" || transaction.length > 20_000) throw new Refused("no transaction");
  if (typeof buyer !== "string" || !UUID.test(buyer)) throw new Refused("no buyer");
  const t = await signedByApple(transaction, rules.root);
  if (t.bundleId !== BUNDLE) throw new Refused("another app");
  if (!rules.environments.includes(t.environment)) throw new Refused("environment");
  if (t.revocationDate) throw new Refused("refunded");
  if (!Object.hasOwn(rules.products, t.productId)) throw new Refused("unknown product");
  const gives = rules.products[t.productId];
  // Checked with each question instead, and never written down (supporter.ts).
  if (gives.what === "supporter") throw new Refused("subscription");
  return {
    transaction_id: t.transactionId,
    product: t.productId,
    what: gives.what,
    amount: gives.amount * (t.quantity ?? 1),
    // Money is never turned away because the talk is missing: it can still be put to one by hand.
    talk: gives.what === "review" && typeof talk === "string" && TALK.test(talk) ? talk : null,
    buyer: await hash(`buyer ${buyer.toLowerCase()}`),
    environment: t.environment,
    bought_at: new Date(t.purchaseDate).toISOString(),
  };
}
