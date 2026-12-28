"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";

export type Provider = "google" | "github";
export type BookmarkKind = "components" | "templates" | "backgrounds" | "loaders" | "design";

type User = { id: string; name: string | null; email: string | null; avatar: string | null; provider: Provider };

type Ctx = {
  user: User | null;
  /** Avatar from the account the person signed in with. */
  avatar: string | null;
  name: string | null;
  provider: Provider | null;
  loading: boolean;
  dialogOpen: boolean;
  /** Why the popup opened, shown under the logo. */
  reason: string | null;
  openSignIn: (reason?: string) => void;
  closeSignIn: () => void;
  /** Goes to Google or GitHub. Only returns, with the reason, when that is not possible. */
  signIn: (p: Provider) => Promise<string | null>;
  signOut: () => Promise<void>;
  isBookmarked: (kind: BookmarkKind, slug: string) => boolean;
  toggleBookmark: (kind: BookmarkKind, slug: string) => Promise<void>;
  bookmarks: Set<string>;
};

const AuthContext = createContext<Ctx | null>(null);

const key = (kind: BookmarkKind, slug: string) => `${kind}:${slug}`;

export function useAuth() {
  const c = useContext(AuthContext);
  if (!c) throw new Error("useAuth must be used inside AuthProvider");
  return c;
}

const send = (method: string, path: string, body?: unknown) => fetch(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });

const PROBLEMS: Record<string, string> = {
  failed: "That sign in did not go through. Please try once more.",
  unavailable: "Sign in is taking a break. Please try again a little later.",
};

const never = () => () => {};

/** What somebody saved without an account. It stays in this browser until they sign in. */
const HERE = "quarry-saved", HERE_CHANGED = "quarry-saved";
const readHere = () => {
  try {
    return localStorage.getItem(HERE) ?? "";
  } catch {
    return "";
  }
};
const writeHere = (keys: string[]) => {
  try {
    if (keys.length) localStorage.setItem(HERE, keys.join(" "));
    else localStorage.removeItem(HERE);
  } catch {}
  window.dispatchEvent(new Event(HERE_CHANGED));
};
const watchHere = (tell: () => void) => {
  window.addEventListener(HERE_CHANGED, tell);
  window.addEventListener("storage", tell);
  return () => {
    window.removeEventListener(HERE_CHANGED, tell);
    window.removeEventListener("storage", tell);
  };
};
const keysHere = () => readHere().split(" ").filter((k) => /^[a-z]+:[a-z0-9][a-z0-9.-]*$/.test(k));

/**
 * Holds the signed in person and their saved items for the whole app. The session is a cookie this code cannot read.
 * A second cookie, `qin`, only says that there is one, so visitors who never signed in cause no request at all.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const expected = useSyncExternalStore(never, () => /(?:^|; )qin=1/.test(document.cookie), () => true);
  const [user, setUser] = useState<User | null>(null);
  const [asked, setAsked] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [mine, setBookmarks] = useState<Set<string>>(new Set());
  const here = useSyncExternalStore(watchHere, readHere, () => "");
  const bookmarks = useMemo(() => (user ? mine : new Set(here.split(" ").filter(Boolean))), [user, mine, here]);

  useEffect(() => {
    if (!/(?:^|; )qin=1/.test(document.cookie)) return;
    let alive = true;
    fetch("/api/me")
      .then((r) => (r.ok ? (r.json() as Promise<{ user: User | null; bookmarks: string[] }>) : null))
      .then((me) => {
        if (!alive || !me) return;
        setUser(me.user);
        setBookmarks(new Set(me.bookmarks));
        // Things saved before signing in move to the account, one by one. What does not arrive stays here for next time.
        const waiting = me.user ? keysHere() : [];
        if (!waiting.length) return;
        setBookmarks(new Set([...me.bookmarks, ...waiting]));
        void (async () => {
          const left: string[] = [];
          for (const k of waiting) {
            const [kind, slug] = k.split(":");
            const res = me.bookmarks.includes(k) ? null : await send("PUT", "/api/bookmarks", { kind, slug }).catch(() => ({ ok: false, status: 0 }));
            // 400 means the item no longer exists, so there is nothing to keep.
            if (res && !res.ok && res.status !== 400) left.push(k);
          }
          writeHere(left);
        })();
      })
      .catch(() => {})
      .finally(() => alive && setAsked(true));
    return () => {
      alive = false;
    };
  }, []);

  // Coming back from Google or GitHub without an account: say so, and clean the address.
  useEffect(() => {
    const url = new URL(window.location.href), problem = PROBLEMS[url.searchParams.get("signin") ?? ""];
    if (!problem) return;
    url.searchParams.delete("signin");
    window.history.replaceState(null, "", url);
    const show = setTimeout(() => {
      setReason(problem);
      setDialogOpen(true);
    });
    return () => clearTimeout(show);
  }, []);

  const signIn = useCallback(async (p: Provider) => {
    const ready = await fetch("/api/auth/providers").then((r) => r.json() as Promise<Record<Provider, boolean>>, () => null);
    if (!ready?.[p]) return PROBLEMS.unavailable;
    const { pathname, search, hash } = window.location;
    window.location.assign(`/api/auth/login/${p}?to=${encodeURIComponent(pathname + search + hash)}`);
    return null;
  }, []);

  const signOut = useCallback(async () => {
    const res = await send("POST", "/api/auth/logout").catch(() => null);
    if (!res?.ok) return;
    setUser(null);
    setBookmarks(new Set());
  }, []);

  const toggleBookmark = useCallback(
    async (kind: BookmarkKind, slug: string) => {
      const k = key(kind, slug), had = bookmarks.has(k);
      if (!user) {
        const kept = keysHere().filter((x) => x !== k);
        writeHere(had ? kept : [...kept, k]);
        return;
      }
      const set = (on: boolean) =>
        setBookmarks((prev) => {
          const next = new Set(prev);
          if (on) next.add(k);
          else next.delete(k);
          return next;
        });
      // update the screen first, then confirm with the database
      set(!had);
      const res = await send(had ? "DELETE" : "PUT", "/api/bookmarks", { kind, slug }).catch(() => null);
      if (res?.ok) return;
      set(had);
      if (res?.status === 401) {
        setUser(null);
        setDialogOpen(true);
      }
    },
    [user, bookmarks],
  );

  const value = useMemo<Ctx>(
    () => ({
      user,
      avatar: user?.avatar ?? null,
      name: user?.name ?? user?.email?.split("@")[0] ?? null,
      provider: user?.provider ?? null,
      loading: expected && !asked && !user,
      dialogOpen,
      reason,
      openSignIn: (why) => {
        setReason(typeof why === "string" ? why : null);
        setDialogOpen(true);
      },
      closeSignIn: () => setDialogOpen(false),
      signIn,
      signOut,
      isBookmarked: (kind, slug) => bookmarks.has(key(kind, slug)),
      toggleBookmark,
      bookmarks,
    }),
    [user, expected, asked, dialogOpen, reason, signIn, signOut, bookmarks, toggleBookmark],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
