// What is for sale, and purchases from the iPhone app. docs/architecture/purchases.md
//
//   {}                                 → { products: [ids] }, empty while nothing is sold
//   { transaction, buyer, talk? }      → { accepted: true, product }, or 400 { error: code }
//
// `transaction` is what Apple signed on the phone, `buyer` a random id the app made, and `talk`
// the one a review is for. The app finishes a purchase only after `accepted`, and sends it again
// until then, so the same one can arrive many times. It is written down once.
//
// Optional: PURCHASE_ENVIRONMENTS, "Production" unless set. There is no key.
// Buyers have no account, so deploy without the JWT check:
//   supabase functions deploy purchase --no-verify-jwt

import { Refused } from "../_shared/apple.ts";
import { PRODUCTS } from "../_shared/products.ts";
import { check, environments } from "../_shared/purchases.ts";
import { admin, json, serve, sha256 } from "../_shared/server.ts";

serve(async (req) => {
  const body = (await req.json().catch(() => null)) ?? {};
  if (body.transaction === undefined) return json({ products: Object.keys(PRODUCTS) });
  try {
    const rules = { products: PRODUCTS, environments: environments(Deno.env.get("PURCHASE_ENVIRONMENTS")) };
    const row = await check(body, rules, sha256);
    const { error } = await admin()
      .from("purchases")
      .upsert(row, { onConflict: "transaction_id", ignoreDuplicates: true });
    if (error) throw error;
    return json({ accepted: true, product: row.product });
  } catch (err) {
    if (!(err instanceof Refused)) throw err;
    console.error("purchase refused:", err.message);
    return json({ error: err.message }, 400);
  }
});
