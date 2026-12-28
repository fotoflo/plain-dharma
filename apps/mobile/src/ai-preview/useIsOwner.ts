import { useMarginalia } from "@/marginalia/AuthContext";

/** Alex's Supabase user id. Set only when an update is made, so it isn't in the repo. */
const OWNER = process.env.EXPO_PUBLIC_ASK_USER;

/**
 * Whether to show who answers on the Ask tab, for testing. This only hides the switch: the
 * function checks the sign-in itself. Without the id, nobody sees it.
 */
export function useIsOwner(): boolean {
  const { userId } = useMarginalia();
  return !!OWNER && userId === OWNER;
}
