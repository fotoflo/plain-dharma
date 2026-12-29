// Whether a question comes from a Supporter. The app sends the transaction Apple signed for the
// subscription along with each question, and we check it here, so there is no list of Supporters
// and nothing about them is kept. docs/architecture/purchases.md

import { BUNDLE, signedByApple } from "./apple.ts";
import type { Rules } from "./purchases.ts";

/** A renewal can reach the phone a little late. */
const LATE_MS = 24 * 3600_000;

/** Never throws. `pass` is whatever the app sent. */
export async function isSupporter(pass: unknown, rules: Rules, now = Date.now()): Promise<boolean> {
  if (typeof pass !== "string" || !pass || pass.length > 20_000) return false;
  try {
    const t = await signedByApple(pass, rules.root);
    return (
      t.bundleId === BUNDLE &&
      rules.environments.includes(t.environment) &&
      !t.revocationDate &&
      Object.hasOwn(rules.products, t.productId) &&
      rules.products[t.productId].what === "supporter" &&
      typeof t.expiresDate === "number" &&
      t.expiresDate + LATE_MS > now
    );
  } catch {
    return false;
  }
}
