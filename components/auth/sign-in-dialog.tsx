"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Loader2, X } from "lucide-react";
import { useAuth, type Provider } from "@/components/auth/auth-provider";
import { cn } from "@/lib/utils";

const Google = () => (
  <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3A12 12 0 0 1 24 36a12 12 0 1 1 0-24c3 0 5.8 1.1 7.9 3l5.7-5.7A20 20 0 1 0 24 44c11 0 20-8 20-20 0-1.3-.1-2.6-.4-3.9Z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8A12 12 0 0 1 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7A20 20 0 0 0 6.3 14.7Z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 12.7 28l-6.6 5.1A20 20 0 0 0 24 44Z" />
    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9Z" />
  </svg>
);
const GitHub = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden>
    <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
  </svg>
);

/** Signing in: one painting, one line about what an account is for, and two buttons. */
export function SignInDialog() {
  const { dialogOpen, closeSignIn, signIn, configured, reason } = useAuth();
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (dialogOpen && !d.open) d.showModal();
    if (!dialogOpen && d.open) d.close();
  }, [dialogOpen]);

  const go = async (p: Provider) => {
    setBusy(p);
    setError(null);
    const err = await signIn(p);
    if (err) {
      setError(err);
      setBusy(null);
    }
  };

  const providers: { id: Provider; label: string; icon: React.ReactNode }[] = [
    { id: "google", label: "Continue with Google", icon: <Google /> },
    { id: "github", label: "Continue with GitHub", icon: <GitHub /> },
  ];

  return (
    <dialog
      ref={ref}
      aria-labelledby="sign-in-title"
      onClose={closeSignIn}
      onClick={(e) => e.target === e.currentTarget && closeSignIn()}
      className="pop m-auto w-[min(52rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-2xl border bg-popover p-0 text-popover-foreground shadow-2xl shadow-black/60"
    >
      <div className="grid md:grid-cols-2">
        <div className="relative h-36 md:h-auto md:min-h-[30rem]">
          <Image src="/backgrounds/living/bouquet.webp" alt="" fill sizes="(min-width: 768px) 416px, 100vw" className="object-cover" />
        </div>
        <div className="relative flex flex-col justify-center px-6 py-8 sm:px-10 md:py-12">
          <Image src="/brand/logo.png" alt="Quarry UI" width={1738} height={389} sizes="140px" className="h-[22px] w-auto self-start" />
          <h2 id="sign-in-title" className="mt-8 text-balance text-2xl font-medium leading-tight tracking-[-0.02em]">{reason ? "Sign in to keep going" : "Keep the pieces you like"}</h2>
          <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">{reason ?? "Save components, templates and backgrounds, find them on any device, and copy as many AI prompts as you need."}</p>
          <div className="mt-7 grid gap-2.5">
            {providers.map((p, i) => (
              <button
                key={p.id}
                type="button"
                disabled={busy !== null}
                onClick={() => go(p.id)}
                className={cn("flex h-11 items-center justify-center gap-3 rounded-full text-sm font-medium transition-colors disabled:opacity-60", i === 0 ? "bg-primary text-primary-foreground hover:bg-primary/85" : "border hover:bg-muted")}
              >
                {busy === p.id ? <Loader2 className="size-5 animate-spin" /> : p.icon}
                {p.label}
              </button>
            ))}
          </div>
          {(error || !configured) && <p role="alert" className="mt-4 text-[0.8125rem] leading-relaxed text-muted-foreground">{error ?? "Sign in is not set up yet. Add your Supabase keys to enable it."}</p>}
          <p className="mt-7 text-xs leading-relaxed text-muted-foreground">
            By continuing you agree to the <Link href="/terms" onClick={closeSignIn} className="underline underline-offset-4 hover:text-foreground">terms</Link> and <Link href="/privacy" onClick={closeSignIn} className="underline underline-offset-4 hover:text-foreground">privacy policy</Link>. We store your name, email and saved items.
          </p>
          <button type="button" onClick={closeSignIn} aria-label="Close" className="absolute right-3 top-3 grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground max-md:-top-33 max-md:bg-black/50 max-md:text-white">
            <X className="size-4" />
          </button>
        </div>
      </div>
    </dialog>
  );
}
