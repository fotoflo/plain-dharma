// The one place that says what is sold and what each thing gives. Empty: nothing is for sale.
// The app asks the `purchase` function for these ids, so it holds no list of its own.
//
// Each id must match a product in App Store Connect. Never change what an id gives once it has
// been sold: add a new id. Prices and names come from Apple, not from here.
//
// A reader who may be in danger never sees a request for money, and the help reply is always
// free. docs/architecture/purchases.md

export type Gives =
  | { what: "questions"; amount: number } // extra questions in Ask
  | { what: "review"; amount: number } // towards a person checking one talk, in shares
  | { what: "tip"; amount: 0 }; // nothing in return

export const PRODUCTS: Record<string, Gives> = {};
