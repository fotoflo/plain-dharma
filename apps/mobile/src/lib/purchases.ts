/**
 * Buying things through Apple. docs/architecture/purchases.md
 *
 * Supporter is a subscription. Apple keeps track of it, so there is nothing to send when it is
 * bought: `supporterPass` goes along with each question instead, and the server checks it.
 *
 * What is for sale comes from the `purchase` function on Supabase, never from here. Any other
 * purchase is finished only after that function has accepted it. Until then we keep a copy, and send it again
 * when the app starts or comes back to the front. The function counts it once.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { requireOptionalNativeModule } from "expo";
import type { Purchase } from "expo-iap";
import { AppState, Platform } from "react-native";

import type { Answer, Trouble } from "@/ai-preview/ask";

import { SUPABASE_URL } from "./supabase";

/** Apple's own name, description and price for it, in the reader's language and currency. */
export type Product = {
  id: string;
  name: string;
  description: string;
  price: string;
  /** How often it is paid. Only a subscription has this. */
  every?: "month" | "year";
};

export type Bought =
  | "done"
  /** Closed Apple's sheet. Say nothing. */
  | "cancelled"
  /** Ask to Buy: a parent has to agree. It arrives by itself later, or never. */
  | "waiting"
  | "offline"
  /** Apple took the money and our server hasn't accepted it yet. It is sent again by itself. */
  | "unconfirmed"
  | "failed";

/** A random id, made at the first purchase. Its presence means there may be something to send. */
const BUYER_KEY = "pd-buyer";
/** Which talk each unfinished review purchase is for, by the id Apple hands back with it. */
const TALKS_KEY = "pd-buyer-talks";
/** Purchases our server hasn't accepted yet, by transaction id. */
const UNSENT_KEY = "pd-buyer-unsent";
const TIMEOUT_MS = 30_000;

/**
 * HARD RULE: a reader who may be in distress never sees a request for money. The server has to
 * have said that every reply in the conversation is calm. A reply without an answer may be a plea
 * to get help, so one of those rules it out too. The daily stop doesn't: the server never stops
 * someone who may be having a hard time.
 */
export const mayOfferMoney = (replies: (Answer | Trouble)[]): boolean =>
  replies.every((r) => r.calm === true && ("answered" in r ? r.answered : r.stop === true));

type Iap = typeof import("expo-iap");
let connected: Promise<Iap | null> | undefined;

/** Null where it can't work: Android, the website, and builds from before StoreKit was added. */
function connect(): Promise<Iap | null> {
  connected ??= (async () => {
    if (Platform.OS !== "ios" || !requireOptionalNativeModule("ExpoIap")) return null;
    const iap = await import("expo-iap");
    // Ask to Buy, and purchases that were interrupted or made outside the app.
    iap.purchaseUpdatedListener((p) => void settle(iap, p));
    await iap.initConnection();
    AppState.addEventListener("change", (s) => s === "active" && void sendAll(iap));
    return iap;
  })().catch(() => {
    connected = undefined;
    return null;
  });
  return connected;
}

async function post(body: object): Promise<Record<string, unknown> | null> {
  if (!SUPABASE_URL) return null;
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/purchase`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: stop.signal,
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function buyer(): Promise<string> {
  const saved = await AsyncStorage.getItem(BUYER_KEY);
  if (saved) return saved;
  const fresh = globalThis.expo.uuidv4();
  await AsyncStorage.setItem(BUYER_KEY, fresh);
  return fresh;
}

const talks = async (): Promise<Record<string, string>> =>
  JSON.parse((await AsyncStorage.getItem(TALKS_KEY)) ?? "{}");

/**
 * Our own copy, because Apple's lists of unfinished purchases can't be relied on: on iOS 26 they
 * can be read once each time the app runs, and the library uses that up as it connects.
 */
let unsent: Promise<Record<string, Purchase>> | undefined;
const loadUnsent = () =>
  (unsent ??= AsyncStorage.getItem(UNSENT_KEY)
    .then((saved) => JSON.parse(saved ?? "{}"))
    .catch(() => ({})));

async function keep(id: string, purchase: Purchase | null): Promise<void> {
  const all = await loadUnsent();
  if (purchase) all[id] = purchase;
  else delete all[id];
  await AsyncStorage.setItem(UNSENT_KEY, JSON.stringify(all));
}

/** By transaction id, because Apple can hand us the same purchase twice at once. */
const settling = new Map<string, Promise<boolean>>();

const isSubscription = (p: Purchase) => "expirationDateIOS" in p && !!p.expirationDateIOS;

/** Sends a purchase to our server and finishes it. False if it has to be sent again. */
function settle(iap: Iap, purchase: Purchase): Promise<boolean> {
  const { id, purchaseToken } = purchase;
  const token = "appAccountToken" in purchase ? purchase.appAccountToken?.toLowerCase() : undefined;
  let job = settling.get(id);
  if (!job) {
    job = (async () => {
      if (isSubscription(purchase)) {
        await iap.finishTransaction({ purchase, isConsumable: false });
        return true;
      }
      await keep(id, purchase).catch(() => {});
      const notes = await talks();
      const talk = token ? notes[token] : undefined;
      const reply = await post({ transaction: purchaseToken, buyer: await buyer(), talk });
      if (reply?.accepted !== true) return false;
      await iap.finishTransaction({ purchase, isConsumable: true });
      await keep(id, null);
      if (token && talk) {
        const left = await talks();
        delete left[token];
        await AsyncStorage.setItem(TALKS_KEY, JSON.stringify(left));
      }
      return true;
    })()
      .catch(() => false)
      .then((ok) => {
        if (!ok) settling.delete(id);
        return ok;
      });
    settling.set(id, job);
  }
  return job;
}

/** What we kept, and what Apple lists: things kept for good, and anything we never saw. */
async function sendAll(iap: Iap): Promise<string[]> {
  const all: Record<string, Purchase> = { ...(await loadUnsent()) };
  for (const p of await iap.getAllTransactionsIOS().catch(() => [])) {
    if (!p.revocationDateIOS && !isSubscription(p)) all[p.id] = p;
  }
  const accepted = new Set<string>();
  for (const p of Object.values(all)) if (await settle(iap, p)) accepted.add(p.productId);
  return [...accepted];
}

/** Once, as the app starts. Does nothing for someone who has never tried to buy anything. */
export async function startPurchases(): Promise<void> {
  const known = await AsyncStorage.getItem(BUYER_KEY).catch(() => null);
  const iap = known ? await connect() : null;
  if (iap) await sendAll(iap);
}

/**
 * What is for sale, with Apple's prices. Empty when nothing is, without a connection, and
 * whenever the conversation on screen rules it out. Outside Ask, pass [].
 */
export async function loadProducts(replies: (Answer | Trouble)[]): Promise<Product[]> {
  if (Platform.OS !== "ios" || !mayOfferMoney(replies)) return [];
  const ids = (await post({}))?.products;
  if (!Array.isArray(ids) || !ids.length) return [];
  const iap = await connect();
  const found = await iap?.fetchProducts({ skus: ids, type: "all" }).catch(() => null);
  return (found ?? [])
    .map((p) => {
      const unit = "subscriptionPeriodUnitIOS" in p ? p.subscriptionPeriodUnitIOS : null;
      return {
        id: p.id,
        name: p.title,
        description: p.description,
        price: p.displayPrice,
        every: unit === "month" || unit === "year" ? unit : undefined,
      };
    })
    .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

/** Opens Apple's sheet. `talk` is the one a review is for. */
export async function buy({ id, every }: Product, talk?: string): Promise<Bought> {
  const iap = await connect();
  if (!iap) return "failed";
  try {
    if (!every) await buyer();
    const token = talk ? globalThis.expo.uuidv4().toLowerCase() : undefined;
    if (token) await AsyncStorage.setItem(TALKS_KEY, JSON.stringify({ ...(await talks()), [token]: talk }));
    const got = await iap.requestPurchase({
      request: { apple: { sku: id, appAccountToken: token } },
      type: every ? "subs" : "in-app",
    });
    const purchase = Array.isArray(got) ? got[0] : got;
    if (!purchase) return "failed";
    return (await settle(iap, purchase)) ? "done" : "unconfirmed";
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === iap.ErrorCode.UserCancelled) return "cancelled";
    if (code === iap.ErrorCode.DeferredPayment) return "waiting";
    if (code === iap.ErrorCode.NetworkError) return "offline";
    return "failed";
  }
}

/** Asking StoreKit is quick. If it ever hangs, the question still goes. */
const PASS_MS = 3000;

/**
 * A running subscription as Apple signed it, or null. It works by itself after a renewal, on
 * the reader's other devices, and for one that started with a free code in the App Store.
 */
export async function supporterPass(): Promise<string | null> {
  const found = (async () => {
    const iap = await connect();
    const active = (await iap?.getAvailablePurchases({ onlyIncludeActiveItemsIOS: true })) ?? [];
    return active.find(isSubscription)?.purchaseToken ?? null;
  })().catch(() => null);
  return Promise.race([found, new Promise<null>((done) => setTimeout(() => done(null), PASS_MS))]);
}

/**
 * "Restore purchases", which Apple wants a button for if something sold is kept for good. Apple
 * may ask for the password. Returns the products our server accepted. Things that are used up,
 * such as questions, don't come back this way.
 */
export async function restore(): Promise<string[]> {
  const iap = await connect();
  if (!iap) return [];
  await iap.restorePurchases().catch(() => {});
  return sendAll(iap);
}
