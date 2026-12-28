# Purchases: buying through Apple, in the iPhone app

The groundwork only. **Nothing is for sale, and readers see no change.** What to sell, the price and the words are not decided.

| Where | What |
|---|---|
| `supabase/functions/_shared/products.ts` | The one list of what is sold and what each thing gives. Empty |
| `apps/mobile/src/lib/purchases.ts` | Load, buy, restore, and send unfinished purchases. No screen uses it |
| `supabase/functions/purchase/` | `{}` in, product ids out. A purchase in, `accepted` out |
| `supabase/functions/_shared/apple.ts` | Checks Apple's signature |
| `supabase/functions/_shared/purchases.ts` | Checks the app, environment and product, and works out what it gives |
| `supabase/functions/_shared/purchases.test.ts` | The tests |
| `supabase/migrations/20261229100000_purchases.sql` | Table `purchases` |

## The hard rule

**A reader who may be in distress never sees a request for money, and the help reply is always free.**

- `loadProducts` needs the conversation on screen, and gives nothing if any reply in it has no answer (`mayOfferMoney`). Such a reply may be a plea to get help, or has the line about crisis lines under it. Without products there is no price to show. Outside Ask, pass `[]`.
- This includes "That's all your questions for today", which has that line under it too. So extra questions can't be offered there. Put the offer somewhere the reader goes on purpose, such as More.
- The rule covers the conversation on screen, not one that was closed. Before a screen elsewhere shows a price, decide how long to hold it back after such a reply.
- In `ask`, the check for danger comes before any limit. It has to stay before any check of what someone bought. Never put a price or a product in a reply from `ask`.

## A purchase, step by step

1. The app asks the function what is for sale, and Apple for the names and prices.
2. Apple takes the money and gives the phone a signed transaction.
3. The app sends that to the function, with a random id made on the phone (`pd-buyer`) and, for a review, the talk.
4. The function checks it and writes one row. The transaction id is the key, so the same purchase again adds nothing.
5. Only then does the app finish the transaction. Until then it keeps a copy (`pd-buyer-unsent`), and sends it again when it starts or comes back to the front.

The copy matters. In the iOS 26.5 simulator, Apple's lists of unfinished purchases can be read once each time the app runs, and `expo-iap` uses that up as it connects. Without the copy, a purchase the server missed was never sent again. One gap is left: if iOS closes the app after Apple takes the money but before the app hears of it, there is no copy yet, and we rely on Apple to hand it over at the next start. Try that on a real iPhone.

`buy` says how it went: `done`, `cancelled`, `waiting` (Ask to Buy), `offline`, `unconfirmed` (paid, and will be sent again) or `failed`.

At start the app does this only if `pd-buyer` exists, so nothing runs for someone who never tried to buy. On a build without the native code everything returns empty.

## What the function checks

Three certificates come with the purchase. They must lead to Apple Root CA - G3 (its SHA-256 is in the code), carry Apple's marks for receipts, and have been valid when it was signed. Then the signature, the bundle id, the environment, that it wasn't refunded, and the product. No key is needed. Like Apple's own library when offline, it doesn't ask whether a certificate was withdrawn.

**Environments.** `PURCHASE_ENVIRONMENTS` is a function secret, `Production` unless set. TestFlight and App Review buy in `Sandbox`, where nobody pays. So with the default, **App Review's test purchase is refused**, and the app may be rejected for it. For the review, set `Production,Sandbox`. TestFlight testers can then get things free, and those rows say `Sandbox`. Purchases made in Xcode are never accepted.

## What is kept

The transaction id, product, what it gives, the talk, a hash of the random id, the environment and two dates. No name, email, account, price or country. It isn't tied to the sign-in, so someone who deletes the app loses unused questions.

## Selling something

1. Make the product in App Store Connect.
2. Add its id and what it gives to `products.ts`, and deploy `purchase`.
3. Build the screen, with `loadProducts` and `buy`. Something kept for good also needs a Restore button.
4. **Questions:** `ask` has to count what was bought (the sum of `amount` for the buyer) against what was used. Not built, and needs a place to count the used ones.
5. **Reviews:** add up `amount` by `talk` for the progress line in `DraftReader.tsx`. Not built. Apple sells at fixed prices, so each amount is its own product.
6. **Tips:** nothing more on the server.
7. Change every text that says nothing is sold, and the privacy page and Apple's privacy answers ("Purchases").

## Refunds

Not handled: something refunded later stays given.

- **App Store Server Notifications** tell us about refunds. Apple signs them the same way, so `signedByApple` can check them. They need a public address entered in App Store Connect, and no key.
- **App Store Server API** can look up a purchase or fetch missed notifications. It needs an In-App Purchase key, made by the owner in App Store Connect (Users and Access, Integrations). It would be a function secret.

## The library

`expo-iap`, pinned exactly because it releases every few days. It is an Expo module on StoreKit 2, listed in Expo's guide, and works with no account or service. We don't use its optional hosted checking (`verifyPurchaseWithProvider`, `kit.openiap.dev`), and nothing is sent there.

- `react-native-iap` has the same author and Swift core, but also needs `react-native-nitro-modules`.
- `react-native-purchases` runs on RevenueCat, a paid service that would see every purchase.
- Its config plugin is left out: it does nothing we need on iOS.
- Android leaves it out (`expo.autolinking` in `apps/mobile/package.json`), or Google Play would list the app as having purchases.
- The build fetches its Swift code from GitHub, so GitHub has to be up.

## Releasing it

It is native code, so it needs a new store build. If a build of the current `version` in `app.json` already exists without it, raise the version first, so each version has one set of native code. JavaScript with this module is safe on older builds: it checks for the native part before loading the library.

## Testing

```bash
deno test --allow-env supabase/functions/_shared/purchases.test.ts
```

In the simulator, use a StoreKit configuration file with made-up ids, and point `EXPO_PUBLIC_SUPABASE_URL` at a local copy of the function with its own product list. Xcode signs those purchases itself, so the real function refuses them by design. Keep the file and the ids out of the repo.

`SKTestSession` works only from a unit test that runs inside the app, not from a UI test. The app also needs the `get-task-allow` entitlement, which our simulator build leaves out. Without either, StoreKit finds no products and says little about why.
