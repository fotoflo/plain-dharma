// Checks that Apple signed a purchase (a StoreKit 2 transaction, as a JWS). It needs no key and
// no call to Apple: the certificates come with the purchase and have to lead to Apple's own root.
// The same steps as Apple's app-store-server-library, without its online check for withdrawn
// certificates.

import { BasicConstraintsExtension, X509Certificate } from "https://esm.sh/@peculiar/x509@1.14.3";

/** SHA-256 of "Apple Root CA - G3", from apple.com/certificateauthority. It ends in 2039. */
export const APPLE_ROOT = "63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179";
export const BUNDLE = "com.plaindharma.app";

// Apple's marks for "signs App Store receipts" and "is Apple's developer relations authority".
// Without them, any other certificate Apple gives out would do.
const SIGNS_RECEIPTS = "1.2.840.113635.100.6.11.1";
const IS_AUTHORITY = "1.2.840.113635.100.6.2.1";

export type Transaction = {
  transactionId: string;
  productId: string;
  bundleId: string;
  environment: string;
  purchaseDate: number;
  signedDate: number;
  quantity?: number;
  revocationDate?: number;
  /** Subscriptions only. */
  expiresDate?: number;
};

/** Why a purchase isn't accepted: a code for logs and the app, never shown to a reader. */
export class Refused extends Error {}

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const unurl = (b64: string) => bytes(b64.replace(/-/g, "+").replace(/_/g, "/"));
const parsed = (b64: string) => JSON.parse(new TextDecoder().decode(unurl(b64)));
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

/** `root` is only ever something else in tests. */
export async function signedByApple(jws: string, root = APPLE_ROOT): Promise<Transaction> {
  try {
    const [head, body, signature, ...more] = jws.split(".");
    const { alg, x5c } = parsed(head);
    if (more.length || alg !== "ES256" || !Array.isArray(x5c) || x5c.length !== 3) throw 0;
    const [leaf, middle, top] = x5c.map((c: string) => new X509Certificate(bytes(c)));
    if (hex(await crypto.subtle.digest("SHA-256", top.rawData)) !== root) throw 0;

    const payload = parsed(body);
    // As in Apple's library: valid when signed, because a phone can send an old purchase.
    const date = new Date(payload.signedDate);
    if (Number.isNaN(date.getTime())) throw 0;
    for (const [cert, by] of [[leaf, middle], [middle, top]]) {
      if (cert.issuer !== by.subject || !(await cert.verify({ publicKey: by.publicKey, date }))) throw 0;
    }
    if (!middle.getExtension(BasicConstraintsExtension)?.ca) throw 0;
    if (!middle.getExtension(IS_AUTHORITY) || !leaf.getExtension(SIGNS_RECEIPTS)) throw 0;

    const ec = { name: "ECDSA", namedCurve: "P-256" };
    const key = await crypto.subtle.importKey("spki", leaf.publicKey.rawData, ec, false, ["verify"]);
    const said = new TextEncoder().encode(`${head}.${body}`);
    if (!(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, unurl(signature), said))) throw 0;
    return payload;
  } catch {
    throw new Refused("not signed by Apple");
  }
}
