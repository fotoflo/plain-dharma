# Purchases: buying through Apple, in the iPhone app

**A draft. Nothing is for sale yet:** the products don't exist in App Store Connect, so Apple gives no prices and the app shows no offer.

## Supporter

What people pay for: a subscription, **$4.99 a month or $49.99 a year**, with no daily stop in Ask. Everyone else gets 10 questions a day. Prices are set in App Store Connect, and the app shows Apple's.

- **The card** (`SupporterCard.tsx`) comes under the third answer of the day, once, with Keep asking. It also comes where the reader's questions for the day run out. `support.ts` counts, on the phone, by the same UTC day as the limit.
- **How the server knows:** the app sends the subscription, as Apple signed it, with each question (`pass`). `supporter.ts` checks the signature, the app, the environment, the product and the end date, and gives one day's grace for a late renewal. There is no list of Supporters, no account and no row in `purchases`.
- So it also works after a reinstall, on the reader's other devices, and when it started outside the app with a code.
- A Supporter skips all three limits, so `ASK_PER_DAY` doesn't cap what their questions cost.
- Leave Billing Grace Period off in App Store Connect, or lengthen `LATE_MS` to match. Otherwise someone in it is stopped after a day.
- If the app has a subscription but the server doesn't accept it, the reader is told so instead of being offered another.

## Free for people who can't pay

The card says to write to hello@plaindharma.com. Reply with a one-time code from Apple. Codes are the way to do it because App Review doesn't allow unlocking things with codes of our own (3.1.1).

1. App Store Connect, the yearly subscription, Offer Codes, create an offer: free, for 1 year, open to new, existing and expired subscribers.
2. **Turn off auto-renewal for the offer.** Otherwise the person is charged $49.99 when the year ends.
3. Make one-time codes. A batch is at least 500, and codes that nobody uses run out after six months at most. Download the list. Never put it in the repo.
4. Send one code per email, with `https://apps.apple.com/redeem?ctx=offercodes&id=<app id>&code=<code>`. The reader taps it, or types the code in the App Store. The next question they ask has no limit.
5. After the year, they write again. One person can use one code per offer, so make a new offer each year.

The app has to be on sale in the App Store first. Apple's pages don't say whether a free code needs a payment method on the Apple Account, or whether a one-year offer is allowed on the monthly plan too. Try one code before promising it to anyone.

| Where | What |
|---|---|
| `supabase/functions/_shared/products.ts` | The one list of what is sold and what each thing gives |
| `supabase/functions/_shared/supporter.ts` | Whether a question comes from a Supporter |
| `apps/mobile/src/ai-preview/SupporterCard.tsx`, `support.ts` | The card, and when it may show |
| `apps/mobile/src/lib/purchases.ts` | Load, buy, restore, and send unfinished purchases, and the Supporter's `pass` |
| `supabase/functions/purchase/` | `{}` in, product ids out. A purchase in, `accepted` out |
| `supabase/functions/_shared/apple.ts` | Checks Apple's signature |
| `supabase/functions/_shared/purchases.ts` | Checks the app, environment and product, and works out what it gives |
| `supabase/functions/_shared/purchases.test.ts` | The tests |
| `supabase/migrations/20261229100000_purchases.sql` | Table `purchases` |

## The hard rule

**A reader who may be in distress never sees a request for money, and the help reply is always free.**

- **No stop.** `ask` looks for words that suggest a hard time (`mayBeStruggling` in `help.ts`: grief, hopelessness, illness, loneliness, abuse, as well as danger), in the question and the earlier turns, in English and Chinese. That reader isn't stopped at 10. Only the limit of their internet address or of the whole day applies, and past those they get the help reply, not a stop.
- **No card.** Each reply says `calm`. It is false for that reader, and when the answer itself says to get help. `mayOfferMoney` wants every reply in the conversation to be calm, and answered or the daily stop. `loadProducts` checks it again, so without it there is no price to show.
- **For a week.** After a reply that isn't calm, the phone shows no card for 7 days, also in new conversations, and sends `gentle` so that there is no stop either.
- An older server that doesn't say `calm` means no card.
- The danger check in `ask` comes before the limits and before the subscription. Keep it so. Never put a price or a product in a reply from `ask`.
- **What it misses:** distress in words that aren't in the list, or in other languages. That is why the line about crisis lines stays on the stop page, above the card.

## Other purchases, step by step

For questions, reviews and tips, none of which is sold. A subscription skips all this: Apple keeps track of it.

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

## Before Supporter goes on sale

1. The Paid Apps agreement, bank and tax details in App Store Connect. The owner does this in person.
2. Make a subscription group "Supporter" with `com.plaindharma.app.supporter.monthly` and `.yearly`, at the same level, with names and descriptions in English and Chinese. An id can't be used again, so check the spelling.
3. Raise `version` in `app.json` to 2.1.0: build 26 is 2.0.0 without this native code.
4. Run the migrations, and deploy `ask` and `purchase`. Older versions of the app keep working.
5. For App Review, set `PURCHASE_ENVIRONMENTS` to `Production,Sandbox`. TestFlight testers then get Supporter free.
6. Tell App Review where it is: ask three questions in the Ask tab. Send the subscriptions with that version.
7. Change the texts that say nothing is sold: `apps/mobile/store.config.json` ("nothing to buy"), `docs/app-store/review-notes.md`, `scripts/asc-review-notes.mjs`, `scripts/asc-add-zh-listing.mjs`, `apps/mobile/STORE_LISTING.md`. The store description also needs links to the terms and the privacy page.
8. Privacy page, English and Chinese: Apple handles the payment, the app sends Apple's signed proof of the subscription with each question, and we don't keep it. Then Apple's privacy answers.

## Selling something else

Add its id and what it gives to `products.ts`. **Questions** need `ask` to count what was bought against what was used. **Reviews** need the sum of `amount` by `talk` in `DraftReader.tsx`. **Tips** need nothing more on the server. None has a screen.

## Refunds

A refunded subscription disappears from the phone by itself. For anything else it isn't handled: something refunded later stays given.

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

`SKTestSession` works only from a unit test that runs inside the app, not from a UI test. The app also needs the `get-task-allow` entitlement, which our simulator build leaves out. Without either, StoreKit finds no products and says little about why. After `setSimulatedError`, every later purchase in that run fails, even with plain StoreKit. Start a new run.
