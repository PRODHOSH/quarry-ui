"use client";

import { motion } from "framer-motion";
import { Bookmark } from "lucide-react";
import { useAuth, type BookmarkKind } from "@/components/auth/auth-provider";
import { cn } from "@/lib/utils";

/**
 * A bookmark toggle for any item. It fills in right away. Signed out, the list stays in this browser. `pill` has a label. `quiet` has no
 * outline and, with a mouse, shows only while its card is hovered or the item is saved.
 */
export function BookmarkButton({
  kind,
  slug,
  variant = "icon",
  className,
}: {
  kind: BookmarkKind;
  slug: string;
  variant?: "icon" | "pill" | "quiet";
  className?: string;
}) {
  const { isBookmarked, toggleBookmark } = useAuth();
  const on = isBookmarked(kind, slug);

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? "Remove from saved" : "Save"}
      title={on ? "Remove from saved" : "Save"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleBookmark(kind, slug);
      }}
      className={cn(
        variant === "quiet"
          ? cn("grid size-9 shrink-0 place-items-center rounded-lg max-lg:size-11 text-muted-foreground transition-[color,opacity] hover:text-foreground", !on && "focus-visible:opacity-100 group-hover:opacity-100 pointer-fine:opacity-0")
          : variant === "icon"
          ? "grid size-9 place-items-center rounded-full border bg-background/90 text-muted-foreground shadow-sm backdrop-blur transition-colors hover:text-foreground"
          : "inline-flex h-10 items-center gap-2 rounded-xl bg-card px-4 text-sm font-medium transition-colors hover:bg-accent max-sm:h-11",
        on && "text-foreground",
        className
      )}
    >
      <motion.span key={String(on)} initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }} className="flex">
        <Bookmark className={cn("size-4", on && "fill-current")} />
      </motion.span>
      {variant === "pill" && (on ? "Saved" : "Save")}
    </button>
  );
}
