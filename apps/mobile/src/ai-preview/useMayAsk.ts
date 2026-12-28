import { useMarginalia } from "@/marginalia/AuthContext";

import { AI_PREVIEW } from "./flag";

/**
 * The one account that sees the Ask tab in a real build, as a Supabase user id. Set only
 * when an update is made, so it isn't in the repo. Unset, nobody sees the tab.
 */
const ASK_USER = process.env.EXPO_PUBLIC_ASK_USER;

/**
 * Whether to show the Ask tab. This only hides it: the function checks the sign-in
 * itself before it answers. The other AI screens stay behind AI_PREVIEW.
 */
export function useMayAsk(): boolean {
  const { userId } = useMarginalia();
  return AI_PREVIEW || (!!ASK_USER && userId === ASK_USER);
}
