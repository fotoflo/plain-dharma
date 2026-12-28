/**
 * The unfinished AI screens: search for any sutta, AI drafts beside the Pāli,
 * funding a human review, and questions about a talk. They run on sample data,
 * except the Ask tab, which sends questions to Claude (see ask.ts). No money moves.
 *
 * Off for readers. `__DEV__` is false in every store, TestFlight and OTA build,
 * so the variable alone can't turn them on there. To see them:
 *
 *   EXPO_PUBLIC_AI_PREVIEW=1 npx expo start --dev-client --clear
 */
export const AI_PREVIEW = __DEV__ && process.env.EXPO_PUBLIC_AI_PREVIEW === "1";
