/**
 * The unfinished AI screens: search for any sutta, AI drafts beside the Pāli,
 * and funding a human review. They run on sample data. No money moves.
 * Ask is in this folder too, but it is live and for everyone (see ask.ts).
 *
 * Off for readers. `__DEV__` is false in every store, TestFlight and OTA build,
 * so the variable alone can't turn them on there. To see them:
 *
 *   EXPO_PUBLIC_AI_PREVIEW=1 npx expo start --dev-client --clear
 */
export const AI_PREVIEW = __DEV__ && process.env.EXPO_PUBLIC_AI_PREVIEW === "1";
