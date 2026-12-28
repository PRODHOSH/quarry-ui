"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

/** Copies the full DESIGN.md text. The file is fetched on click so it never bloats the page. */
export function CopyDesign({ slug, className }: { slug: string; className?: string }) {
  const [done, setDone] = useState(false);

  const copy = async () => {
    try {
      const text = await fetch(`/design-md/${slug}.md`).then((r) => r.text());
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={cn("inline-flex h-10 items-center gap-2 rounded-xl max-sm:h-11 bg-primary px-4 text-sm font-medium text-primary-foreground transition-transform active:scale-95", className)}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={String(done)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.14 }} className="flex items-center gap-2">
          {done ? <Check className="size-4" /> : <Copy className="size-4" />}
          {done ? "Copied" : "Copy DESIGN.md"}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
