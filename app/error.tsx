"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reloadIfOutdated, report } from "@/lib/report";

/** Shown in place of a page that broke. The sidebar and search around it keep working. */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    if (!reloadIfOutdated(error)) report(error, "page");
  }, [error]);
  return (
    <div role="alert" className="grid min-h-[60svh] place-items-center text-center">
      <div className="max-w-md">
        <h1 className="text-balance text-[2rem] font-medium leading-[1.1] tracking-[-0.025em] sm:text-[2.5rem]">This page hit a crack</h1>
        <p className="mt-4 leading-relaxed text-muted-foreground">Something on it stopped working. We have been told, and trying again often helps.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => retry()} className="h-11 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">Try again</button>
          <Link href="/" className="grid h-11 place-items-center rounded-full border px-6 text-sm font-medium transition-colors hover:bg-muted">Go to the home page</Link>
        </div>
      </div>
    </div>
  );
}
