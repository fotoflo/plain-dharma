/**
 * Auth + Margin Notes sync provider for mobile.
 *
 * Combines what the web splits across `src/lib/supabase.ts` and
 * `useMarginalia.ts`, adapted to RN's deep-link magic-link flow:
 *
 *  - `signInWithEmail(email)` sends a Supabase magic link whose `emailRedirectTo`
 *    is a `mobile://` deep link built with expo-linking `createURL`.
 *  - When the user taps the link, the OS hands the URL back to the app. We parse
 *    the implicit-flow tokens (which arrive in the URL *fragment*,
 *    `#access_token=…&refresh_token=…`) and call `supabase.auth.setSession`.
 *    expo-linking's `parse` only reads query params, so we parse the fragment by
 *    hand.
 *  - On a live session we run the same local↔remote merge the web does and
 *    write-through every change.
 *
 * Local-first: marks render from AsyncStorage immediately; sync layers on once
 * signed in. If Supabase env is absent, the whole thing degrades to local-only.
 */

import type { Session } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { getSupabase, isSyncConfigured } from "@/lib/supabase";
import { track } from "@/lib/telemetry";

import {
  deleteRemote,
  getMarks,
  getMarksSnapshot,
  insertRemote,
  loadMarksOnce,
  setMarks,
  subscribeMarks,
  syncOnSignIn,
  updateRemoteFields,
  updateRemoteNote,
} from "./store";
import type { MarginMark } from "./types";

/** Deep link the magic link returns to. Built once from the app scheme. */
export const AUTH_REDIRECT_URL = Linking.createURL("auth/callback");

type AuthContextValue = {
  marks: MarginMark[];
  signedIn: boolean;
  userId: string | null;
  email: string | null;
  syncAvailable: boolean;
  add: (mark: MarginMark) => void;
  updateNote: (id: string, note: string | null) => void;
  updateMark: (id: string, fields: Partial<Pick<MarginMark, "note" | "color">>) => void;
  remove: (id: string) => void;
  signInWithEmail: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<{ ok: boolean; error?: string }>;
  /** Set when a returned magic link carried an error (expired / already used). */
  authError: string | null;
};

/** Pull a Supabase auth error out of a returned deep link (fragment or query). */
function authErrorFromUrl(url: string | null): string | null {
  if (!url || !url.includes("auth/callback")) return null;
  const hashIndex = url.indexOf("#");
  const fragment = hashIndex >= 0 ? url.slice(hashIndex + 1) : "";
  const fp = new URLSearchParams(fragment);
  const q = Linking.parse(url).queryParams ?? {};
  const pick = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const code = fp.get("error_code") ?? pick(q.error_code) ?? "";
  const err = fp.get("error") ?? pick(q.error) ?? "";
  const desc = String(fp.get("error_description") ?? pick(q.error_description) ?? "");
  if (!err && !code) return null;
  if (code === "otp_expired" || /expired|invalid|already/i.test(desc)) {
    return "That sign-in link has expired or was already used. Request a fresh one below.";
  }
  return desc
    ? decodeURIComponent(desc.replace(/\+/g, " "))
    : "Sign-in didn’t complete. Please try again.";
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Parse implicit-flow auth tokens from a returned deep link's fragment/query. */
function tokensFromUrl(
  url: string,
): { access_token: string; refresh_token: string } | null {
  // Tokens normally come back in the fragment (#access_token=…). Fall back to
  // the query string in case a provider returns them there.
  const hashIndex = url.indexOf("#");
  const fragment = hashIndex >= 0 ? url.slice(hashIndex + 1) : "";
  const params = new URLSearchParams(fragment);

  let access = params.get("access_token");
  let refresh = params.get("refresh_token");

  if (!access || !refresh) {
    const parsed = Linking.parse(url);
    const q = parsed.queryParams ?? {};
    const pick = (v: string | string[] | undefined) =>
      Array.isArray(v) ? v[0] : v;
    access = access ?? pick(q.access_token) ?? null;
    refresh = refresh ?? pick(q.refresh_token) ?? null;
  }

  if (access && refresh) return { access_token: access, refresh_token: refresh };
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const marks = useSyncExternalStore(subscribeMarks, getMarksSnapshot, getMarksSnapshot);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const syncedRef = useRef(false);
  const incomingUrl = Linking.useURL();
  // Derived (not stateful) so it's reliable: this provider's useURL is mounted
  // at app start and catches the deep-link event that the late-mounted callback
  // screen misses. Naturally clears when a new (successful) link arrives.
  const authError = useMemo(() => authErrorFromUrl(incomingUrl), [incomingUrl]);

  // Apply a session to local state and run the one-time merge on sign-in.
  const onSession = useCallback(async (session: Session | null) => {
    const uid = session?.user.id ?? null;
    setUserId(uid);
    setEmail(session?.user.email ?? null);
    if (uid && !syncedRef.current) {
      syncedRef.current = true;
      const sb = getSupabase();
      if (sb) {
        const merged = await syncOnSignIn(sb, uid, getMarks());
        setMarks(merged);
      }
    }
    if (!uid) syncedRef.current = false;
  }, []);

  // Load local marks + restore any persisted session, and subscribe to changes.
  useEffect(() => {
    loadMarksOnce();
    const sb = getSupabase();
    if (!sb) return;

    let cancelled = false;
    sb.auth.getSession().then(async ({ data }) => {
      if (cancelled) return;
      // getSession() returns whatever is in AsyncStorage without validating it.
      // A stale build (or a long-idle / rotated token) can leave a session whose
      // refresh token the server rejects ("Invalid Refresh Token"). Validate it
      // up front so a dead session self-heals to local-only instead of stranding
      // a broken "signed in" state. getUser() forces a refresh if the access
      // token is stale, surfacing the bad refresh token here where we can purge it.
      if (data.session) {
        const { error } = await sb.auth.getUser();
        if (error) {
          await sb.auth.signOut({ scope: "local" }).catch(() => {});
          if (!cancelled) onSession(null);
          return;
        }
      }
      onSession(data.session);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      if (!cancelled) onSession(session);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [onSession]);

  // Handle the magic-link deep link: extract tokens and set the session.
  useEffect(() => {
    if (!incomingUrl || !incomingUrl.includes("auth/callback")) return;
    const sb = getSupabase();
    if (!sb) return;
    const tokens = tokensFromUrl(incomingUrl);
    if (tokens) {
      sb.auth
        .setSession(tokens)
        .then(({ error }) => {
          if (!error) track("sign_in");
        })
        .catch(() => {});
    }
  }, [incomingUrl]);

  const add = useCallback(
    (mark: MarginMark) => {
      setMarks([...getMarks(), mark]);
      const sb = getSupabase();
      if (sb && userId) {
        insertRemote(sb, userId, mark).then((ok) => {
          if (ok) {
            setMarks(getMarks().map((m) => (m.id === mark.id ? { ...m, synced: true } : m)));
          }
        });
      }
    },
    [userId],
  );

  const updateNote = useCallback(
    (id: string, note: string | null) => {
      setMarks(getMarks().map((m) => (m.id === id ? { ...m, note } : m)));
      const sb = getSupabase();
      if (sb && userId) updateRemoteNote(sb, id, note);
    },
    [userId],
  );

  const updateMark = useCallback(
    (id: string, fields: Partial<Pick<MarginMark, "note" | "color">>) => {
      setMarks(getMarks().map((m) => (m.id === id ? { ...m, ...fields } : m)));
      const sb = getSupabase();
      if (sb && userId) updateRemoteFields(sb, id, fields);
    },
    [userId],
  );

  const remove = useCallback(
    (id: string) => {
      setMarks(getMarks().filter((m) => m.id !== id));
      const sb = getSupabase();
      if (sb && userId) deleteRemote(sb, id);
    },
    [userId],
  );

  const signInWithEmail = useCallback(async (mail: string) => {
    const sb = getSupabase();
    if (!sb) return { ok: false, error: "Sync isn’t available right now." };
    const { error } = await sb.auth.signInWithOtp({
      email: mail,
      options: { emailRedirectTo: AUTH_REDIRECT_URL },
    });
    return error ? { ok: false, error: error.message } : { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    const sb = getSupabase();
    if (sb) await sb.auth.signOut();
    syncedRef.current = false;
  }, []);

  // Permanently delete the account (App Store 5.1.1(v)). The Edge Function
  // deletes the auth user with the service role, which cascades to the user's
  // synced marginalia rows; we then clear the local session + notes.
  const deleteAccount = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return { ok: false, error: "Sync isn’t available right now." };
    const { error } = await sb.functions.invoke("delete-account", { method: "POST" });
    if (error) return { ok: false, error: error.message };
    await sb.auth.signOut().catch(() => {});
    setMarks([]);
    syncedRef.current = false;
    return { ok: true };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      marks,
      signedIn: userId != null,
      userId,
      email,
      syncAvailable: isSyncConfigured(),
      add,
      updateNote,
      updateMark,
      remove,
      signInWithEmail,
      signOut,
      deleteAccount,
      authError,
    }),
    [marks, userId, email, add, updateNote, updateMark, remove, signInWithEmail, signOut, deleteAccount, authError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useMarginalia(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useMarginalia must be used within an AuthProvider");
  return ctx;
}
