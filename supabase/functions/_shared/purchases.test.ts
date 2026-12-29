// deno test --allow-env supabase/functions/_shared/purchases.test.ts
//
// Makes its own certificates in the shape of Apple's, then tries good and bad purchases.

import { BasicConstraintsExtension, Extension, X509Certificate, X509CertificateGenerator } from "https://esm.sh/@peculiar/x509@1.14.3";
import { APPLE_ROOT, signedByApple } from "./apple.ts";
import { mayBeInDanger, mayBeStruggling } from "./help.ts";
import { check, environments, type Rules } from "./purchases.ts";
import { isSupporter } from "./supporter.ts";

const P256 = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" };
const P384 = { name: "ECDSA", namedCurve: "P-384", hash: "SHA-384" };
const DAY = 86_400_000;
const NOW = Date.now();
const BUYER = "0b0e7a52-6a0e-4c0a-9d5a-1f2e3d4c5b6a";
const LEAF = "1.2.840.113635.100.6.11.1";
const MIDDLE = "1.2.840.113635.100.6.2.1";

const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer)));
const url = (s: string) => s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const part = (o: unknown) => url(b64(new TextEncoder().encode(JSON.stringify(o))));
const sha = async (b: BufferSource) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map((x) => x.toString(16).padStart(2, "0")).join("");
const hash = (t: string) => sha(new TextEncoder().encode(t));
const pair = (alg: EcKeyGenParams) => crypto.subtle.generateKey(alg, true, ["sign", "verify"]) as Promise<CryptoKeyPair>;
const mark = (oid: string) => new Extension(oid, false, new Uint8Array([5, 0]));

type Odd = { noLeafMark?: true; noMiddleMark?: true; notAuthority?: true; ended?: true; otherIssuer?: true };

async function chain(odd: Odd = {}) {
  const [root, middle, leaf, other] = await Promise.all([pair(P384), pair(P384), pair(P256), pair(P384)]);
  const dates = { notBefore: new Date(NOW - 30 * DAY), notAfter: new Date(NOW + 30 * DAY) };
  const top = await X509CertificateGenerator.createSelfSigned({
    name: "CN=Test Root", keys: root, signingAlgorithm: P384, ...dates, extensions: [new BasicConstraintsExtension(true)],
  });
  const mid = await X509CertificateGenerator.create({
    subject: "CN=Test Middle", issuer: "CN=Test Root", publicKey: middle.publicKey,
    signingKey: (odd.otherIssuer ? other : root).privateKey, signingAlgorithm: P384, ...dates,
    extensions: [new BasicConstraintsExtension(!odd.notAuthority), ...(odd.noMiddleMark ? [] : [mark(MIDDLE)])],
  });
  const end = await X509CertificateGenerator.create({
    subject: "CN=Test Leaf", issuer: "CN=Test Middle", publicKey: leaf.publicKey,
    signingKey: middle.privateKey, signingAlgorithm: P384,
    ...dates, ...(odd.ended && { notAfter: new Date(NOW - DAY) }),
    extensions: odd.noLeafMark ? [] : [mark(LEAF)],
  });
  const x5c = [end, mid, top].map((c) => b64(c.rawData));
  const sign = async (over: Record<string, unknown> = {}, head: Record<string, unknown> = {}) => {
    const payload = {
      transactionId: "2000000000000001", productId: "test.questions", bundleId: "com.plaindharma.app",
      environment: "Production", purchaseDate: NOW, signedDate: NOW, quantity: 1, type: "Consumable", ...over,
    };
    const said = `${part({ alg: "ES256", x5c, ...head })}.${part(payload)}`;
    const signature = await crypto.subtle.sign(P256, leaf.privateKey, new TextEncoder().encode(said));
    return `${said}.${url(b64(signature))}`;
  };
  return { sign, x5c, root: await sha(top.rawData) };
}

const good = await chain();
const RULES: Rules = {
  products: {
    "test.questions": { what: "questions", amount: 20 },
    "test.review": { what: "review", amount: 1 },
    "test.tip": { what: "tip", amount: 0 },
    "test.supporter": { what: "supporter", amount: 0 },
  },
  environments: ["Production"],
  root: good.root,
};
const tryIt = (transaction: unknown, rules: Partial<Rules> = {}, more = {}) =>
  check({ transaction, buyer: BUYER, ...more }, { ...RULES, ...rules }, hash);

function same(got: unknown, wanted: unknown) {
  if (JSON.stringify(got) !== JSON.stringify(wanted)) throw new Error(`got ${JSON.stringify(got)}, wanted ${JSON.stringify(wanted)}`);
}
async function refused(why: string, attempt: Promise<unknown>) {
  same(await attempt.then(() => "accepted", (e) => e.message), why);
}
const UNSIGNED = "not signed by Apple";

Deno.test("a good purchase is accepted, and only a hash of the buyer is kept", async () => {
  same(await tryIt(await good.sign()), {
    transaction_id: "2000000000000001", product: "test.questions", what: "questions", amount: 20, talk: null,
    buyer: await hash(`buyer ${BUYER}`), environment: "Production", bought_at: new Date(NOW).toISOString(),
  });
});
Deno.test("three at once give three times as much", async () => {
  same((await tryIt(await good.sign({ quantity: 3 }))).amount, 60);
});
Deno.test("a review keeps its talk, and other things don't", async () => {
  same((await tryIt(await good.sign({ productId: "test.review" }), {}, { talk: "sn7.2" })).talk, "sn7.2");
  same((await tryIt(await good.sign({ productId: "test.review" }), {}, { talk: "<b>" })).talk, null);
  same((await tryIt(await good.sign(), {}, { talk: "sn7.2" })).talk, null);
});
Deno.test("the wrong root", async () => {
  await refused(UNSIGNED, tryIt(await (await chain()).sign()));
  await refused(UNSIGNED, tryIt(await good.sign(), { root: undefined })); // Apple's, as in production
});
Deno.test("a chain that names the right root but wasn't signed by it", async () => {
  const c = await chain({ otherIssuer: true });
  await refused(UNSIGNED, tryIt(await c.sign(), { root: c.root }));
});
Deno.test("our own leaf under someone else's genuine certificates", async () => {
  const c = await chain();
  await refused(UNSIGNED, tryIt(await c.sign({}, { x5c: [c.x5c[0], good.x5c[1], good.x5c[2]] })));
});
Deno.test("certificates without Apple's marks, or that aren't an authority, or have ended", async () => {
  for (const odd of [{ noLeafMark: true }, { noMiddleMark: true }, { notAuthority: true }, { ended: true }] as Odd[]) {
    const c = await chain(odd);
    await refused(UNSIGNED, tryIt(await c.sign(), { root: c.root }));
  }
});
Deno.test("changed after signing", async () => {
  const [h, , s] = (await good.sign()).split(".");
  const [, p] = (await good.sign({ productId: "test.review" })).split(".");
  await refused(UNSIGNED, tryIt(`${h}.${p}.${s}`));
});
Deno.test("no algorithm, a missing chain, and rubbish", async () => {
  await refused(UNSIGNED, tryIt(await good.sign({}, { alg: "none" })));
  await refused(UNSIGNED, tryIt(await good.sign({}, { x5c: undefined })));
  await refused(UNSIGNED, tryIt(await good.sign({}, { x5c: good.x5c.slice(2) })));
  await refused(UNSIGNED, tryIt("a.b.c"));
  await refused("no transaction", tryIt(undefined));
  await refused("no transaction", tryIt("x".repeat(20_001)));
  await refused("no buyer", tryIt(await good.sign(), {}, { buyer: "me" }));
});
Deno.test("another app, an unknown product, and a refund", async () => {
  await refused("another app", tryIt(await good.sign({ bundleId: "com.example.app" })));
  await refused("unknown product", tryIt(await good.sign({ productId: "test.other" })));
  await refused("unknown product", tryIt(await good.sign({ productId: "constructor" })));
  await refused("unknown product", tryIt(await good.sign(), { products: {} }));
  await refused("refunded", tryIt(await good.sign({ revocationDate: NOW })));
});
Deno.test("Sandbox counts only when the setting says so, and Xcode never", async () => {
  await refused("environment", tryIt(await good.sign({ environment: "Sandbox" }), { environments: environments() }));
  await refused("environment", tryIt(await good.sign({ environment: "Xcode" }), { environments: environments("Production,Sandbox,Xcode") }));
  same((await tryIt(await good.sign({ environment: "Sandbox" }), { environments: environments("Production, Sandbox") })).environment, "Sandbox");
  same(environments(""), []);
});

Deno.test("a running subscription is a Supporter, and nothing else is", async () => {
  const pass = (over = {}) => good.sign({ productId: "test.supporter", expiresDate: NOW + DAY, ...over });
  const is = async (p: unknown, rules: Partial<Rules> = {}) => isSupporter(p, { ...RULES, ...rules }, NOW);
  same(await is(await pass()), true);
  same(await is(await pass({ expiresDate: NOW - DAY / 2 })), true); // a late renewal
  same(await is(await pass({ expiresDate: NOW - 2 * DAY })), false);
  same(await is(await pass({ expiresDate: undefined })), false);
  same(await is(await pass({ revocationDate: NOW })), false);
  same(await is(await pass({ bundleId: "com.example.app" })), false);
  same(await is(await pass({ productId: "test.tip" })), false);
  same(await is(await pass({ productId: "constructor" })), false);
  same(await is(await pass({ environment: "Sandbox" })), false);
  same(await is(await pass({ environment: "Sandbox" }), { environments: ["Production", "Sandbox"] }), true);
  same(await is(await pass(), { root: undefined }), false);
  for (const junk of [undefined, null, "", "a.b.c", 5, {}, "x".repeat(20_001)]) same(await is(junk), false);
});
Deno.test("a subscription is never written down as a purchase", async () => {
  await refused("subscription", tryIt(await good.sign({ productId: "test.supporter", expiresDate: NOW + DAY })));
});
Deno.test("who isn't stopped or shown a price", () => {
  const hard = [
    "I don't want to be alive", "I feel hopeless", "My mother died last week", "I can’t cope any more", "I'm so alone", "Nobody loves me",
    "I was told I have cancer", "I lost my job", "How do I live with depression?", "what happens when I die", "I hate myself", "I keep relapsing",
    "我很绝望", "我妈妈去世了", "我撑不下去了", "没人在乎我",
  ];
  const calm = [
    "How do I stop being angry?", "Which kinds of business should I stay out of?", "When is it right to tell someone a hard truth?",
    "What are the four noble truths?", "What about at work?", "Can I eat meat?", "What is right speech?", "How should I meditate?", "佛陀怎么说愤怒？",
  ];
  same(hard.filter((q) => !mayBeStruggling(q)), []);
  same(calm.filter((q) => mayBeStruggling(q)), []);
  same(calm.filter((q) => mayBeInDanger(q)), []);
});

// Apple's own certificates, public, from the tests of apple/app-store-server-library-node. There is
// no purchase signed with them here, only the chain.
Deno.test("Apple's real certificates have the marks and the root this looks for", async () => {
  const [root, middle, leaf] = APPLES.map((c) => new X509Certificate(c));
  same(await sha(root.rawData), APPLE_ROOT);
  const date = new Date("2026-06-01");
  same(await leaf.verify({ publicKey: middle.publicKey, date }), true);
  same(await middle.verify({ publicKey: root.publicKey, date }), true);
  same([leaf.issuer === middle.subject, middle.issuer === root.subject], [true, true]);
  same([!!leaf.getExtension(LEAF), !!middle.getExtension(MIDDLE)], [true, true]);
  same(middle.getExtension(BasicConstraintsExtension)?.ca, true);
  // With Apple's certificates but our signature, it is refused.
  await refused(UNSIGNED, signedByApple(await good.sign({}, { x5c: [leaf, middle, root].map((c) => b64(c.rawData)) })));
});
const APPLES = [
  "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",
];
