"use client";

import { useRef } from "react";
import Link from "next/link";
import { Bookmark, LogOut, Mail, Sparkles } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { CONTACT_EMAIL } from "@/lib/site";
import { cn } from "@/lib/utils";

/** The person's picture, or their first letter. */
export function Avatar({ className }: { className?: string }) {
  const { avatar, name } = useAuth();
  return (
    <span className={cn("block size-8 overflow-hidden rounded-full bg-muted", className)}>
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={avatar} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
      ) : (
        <span className="grid size-full place-items-center text-sm font-medium">{(name ?? "?")[0]?.toUpperCase()}</span>
      )}
    </span>
  );
}

const ROW = "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

/** Signed out: one button. Signed in: the avatar, with everything personal behind it. */
export function AccountMenu() {
  const { user, name, provider, loading, bookmarks, openSignIn, signOut } = useAuth();
  const menu = useRef<HTMLDivElement>(null);
  const close = () => menu.current?.hidePopover();

  if (loading) return <Skeleton className="size-8 rounded-full" />;
  if (!user)
    return (
      <button type="button" onClick={() => openSignIn()} className="h-9 shrink-0 whitespace-nowrap rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition-transform active:scale-[0.97]">
        Sign in
      </button>
    );

  return (
    <>
      <button type="button" popoverTarget="account-menu" aria-label="Your account" className="ml-1 rounded-full transition-shadow hover:ring-2 hover:ring-foreground/25">
        <Avatar />
      </button>
      <div ref={menu} id="account-menu" popover="auto" className="fixed inset-auto right-4 top-[3.75rem] m-0 w-64 rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-2xl shadow-black/50 sm:right-8 lg:right-6 menu-pop">
        <div className="flex items-center gap-3 px-3 pb-3 pt-2.5">
          <Avatar className="size-9" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="truncate text-xs text-muted-foreground">{provider ? `Signed in with ${provider === "google" ? "Google" : "GitHub"}` : user.email}</p>
          </div>
        </div>
        <Link href="/bookmarks" onClick={close} className={ROW}>
          <Bookmark className="size-4" /> <span className="flex-1">Saved</span>
          {bookmarks.size > 0 && <span className="text-xs tabular-nums">{bookmarks.size}</span>}
        </Link>
        <Link href="/waitlist" onClick={close} className={ROW}>
          <Sparkles className="size-4" /> Quarry Pro waitlist
        </Link>
        <a href={`mailto:${CONTACT_EMAIL}?subject=Quarry%20UI%20feedback`} className={ROW}>
          <Mail className="size-4" /> Send feedback
        </a>
        <div className="mx-3 my-1.5 h-px bg-border" />
        <button type="button" onClick={() => { close(); signOut(); }} className={ROW}>
          <LogOut className="size-4" /> Sign out
        </button>
      </div>
    </>
  );
}
