"use client";

import { Pause, Play } from "lucide-react";
import { setPreviews, usePreviews } from "@/components/site/use-previews";

/** Stops or starts every moving preview on the site, and remembers the choice. */
export function PreviewToggle() {
  const on = usePreviews();
  const Icon = on ? Pause : Play;
  return (
    <button type="button" onClick={() => setPreviews(!on)} className="inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors hover:bg-muted">
      <Icon aria-hidden className="size-3.5 fill-current" /> {on ? "Pause previews" : "Play previews"}
    </button>
  );
}
