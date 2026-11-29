import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * Who is signed in. Accounts are handled by the Netlify Functions under /api
 * (netlify/functions/auth.mts, session.mts): the session is an HttpOnly cookie, so
 * this code never sees a token. It only asks the server who is signed in.
 *
 * NOTE: sign-in is our own email + password system stored in Netlify Blobs, as a
 * stand-in until AHC chooses a permanent one (see README → Accounts).
 */
const AuthCtx = createContext(null);

/** fetch() for our JSON API: throws an Error with the server's message on failure. */
export async function apiFetch(path, { method = "GET", body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* not JSON (e.g. the API isn't running) */
  }
  // No JSON (e.g. the functions aren't deployed and the page itself came back): treat it as unreachable.
  if (!res.ok || !data || typeof data !== "object") throw new Error(data?.error ?? "We couldn't reach the AHC server. Check your connection and try again.");
  return data;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = still checking
  useEffect(() => {
    apiFetch("/api/me").then((d) => setUser(d.user), () => setUser(null));
  }, []);
  const signIn = useCallback(async (email, password) => (setUser((await apiFetch("/api/auth/login", { method: "POST", body: { email, password } })).user)), []);
  const signUp = useCallback(async (name, email, password) => (setUser((await apiFetch("/api/auth/signup", { method: "POST", body: { name, email, password } })).user)), []);
  const signOut = useCallback(async () => {
    await apiFetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);
  const rename = useCallback(async (name) => setUser((await apiFetch("/api/me", { method: "PATCH", body: { name } })).user), []);
  const value = useMemo(() => ({ user, loading: user === undefined, signIn, signUp, signOut, rename }), [user, signIn, signUp, signOut, rename]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);

/** A safe place to go after signing in: only paths on this site. */
export function safeNext(next, fallback) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}
