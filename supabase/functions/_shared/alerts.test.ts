// node --experimental-strip-types --test supabase/functions/_shared/alerts.test.ts
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { accountText, donationIn, donationText, isOurs, signedByStripe, type Session } from "./alerts.ts";

const session: Session = {
  id: "cs_live_1", object: "checkout.session", livemode: true, payment_status: "paid", amount_total: 1000, currency: "usd",
  payment_intent: "pi_3abc", metadata: { app: "plain_dharma", file: "pdf" }, customer_details: { email: "someone@mail.org" },
};
const event = (object: Partial<Session>, type = "checkout.session.completed") => ({ type, data: { object: { ...session, ...object } } });

test("a new account is counted and never named", () => {
  assert.equal(accountText(9, false), "🌱 New account on Plain Dharma. 9 in all.");
  assert.equal(accountText(null, true), "🌱 🧪 Test, not a reader. New account on Plain Dharma.");
});

test("a donation says how much and what for, and never who", () => {
  const text = donationText(session, false);
  assert.equal(text, "💛 Donation to Plain Dharma: $10.00, with the PDF. <https://dashboard.stripe.com/payments/pi_3abc|Open in Stripe>");
  assert.match(donationText({ ...session, livemode: false }, false), /Test, not a reader.*\/test\/payments\//);
});

test("only our own paid checkouts count", () => {
  assert.equal(donationIn(event({}))?.id, "cs_live_1");
  assert.equal(donationIn(event({}, "checkout.session.async_payment_succeeded"))?.id, "cs_live_1");
  assert.equal(donationIn(event({ payment_status: "unpaid" })), null);
  assert.equal(donationIn(event({ metadata: { app: "groove_school_pdf" } })), null);
  assert.equal(donationIn(event({ metadata: null })), null);
  assert.equal(donationIn(event({}, "invoice.paid")), null);
  assert.equal(donationIn({}), null);
});

test("our own addresses are told apart, +tags and capitals included", () => {
  for (const e of ["owner@mail.org", "Owner+test@mail.org", "PlainDharma+reviewer@gmail.com", "x@plaindharma.com", "x@example.com"]) assert.ok(isOurs(e, "owner@mail.org"), e);
  for (const e of ["someone@mail.org", "x@notplaindharma.com", "", null]) assert.ok(!isOurs(e, "owner@mail.org"), String(e));
});

test("Stripe's signature", async () => {
  const now = 1_800_000_000_000, t = now / 1000;
  const sign = (body: string, secret: string, at: number) => `t=${at},v1=${createHmac("sha256", secret).update(`${at}.${body}`).digest("hex")}`;
  assert.ok(await signedByStripe("{}", sign("{}", "whsec_a", t), "whsec_a", now));
  assert.ok(await signedByStripe("{}", `t=${t},v1=${"0".repeat(64)},${sign("{}", "whsec_a", t).split(",")[1]}`, "whsec_a", now), "one of two, while a secret is being changed");
  assert.ok(!await signedByStripe("{} ", sign("{}", "whsec_a", t), "whsec_a", now));
  assert.ok(!await signedByStripe("{}", sign("{}", "whsec_b", t), "whsec_a", now));
  assert.ok(!await signedByStripe("{}", sign("{}", "whsec_a", t - 301), "whsec_a", now));
  for (const h of [null, "", "t=,v1=", `t=${t}`, `t=${t},v1=zz`]) assert.ok(!await signedByStripe("{}", h, "whsec_a", now));
});
