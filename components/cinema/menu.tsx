"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

type Props = { links: { href: string; label: string }[]; action?: { href: string; label: string }; className?: string; panelClassName?: string; actionClassName?: string };

/** The phone menu. A native dialog, so focus, Escape and the back layer behave the way people expect. */
export function PhoneMenu({ links, action, className, panelClassName, actionClassName }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <>
      <button type="button" aria-label="Open menu" onClick={() => dialog.current?.showModal()} className={cn("grid size-11 place-items-center md:hidden", className)}>
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M4 8.5h16M4 15.5h16" /></svg>
      </button>
      <dialog ref={dialog} aria-label="Menu" onClick={(e) => { if (e.target === e.currentTarget) close(); }} className={cn("m-0 h-dvh max-h-none w-full max-w-none flex-col justify-between p-6 pb-10 open:flex", panelClassName)}>
        <button type="button" aria-label="Close menu" onClick={close} className="-mr-2 -mt-1 grid size-11 place-items-center self-end">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
        <nav className="flex flex-col gap-1">
          {links.map((l) => <a key={l.href} href={l.href} onClick={close} className="py-2 text-4xl">{l.label}</a>)}
        </nav>
        {action && <a href={action.href} onClick={close} className={cn("grid h-14 place-items-center", actionClassName)}>{action.label}</a>}
      </dialog>
    </>
  );
}
