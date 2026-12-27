import type { Metadata } from "next";
import Link from "next/link";
import { NotFoundStone } from "@/registry/quarry/not-found-stone";

export const metadata: Metadata = { title: "Not found" };

const LINKS = [
  { href: "/components", label: "Components" },
  { href: "/templates", label: "Templates" },
  { href: "/backgrounds", label: "Backgrounds" },
];

/** The site is a quarry, so a missing page is bare rock. */
export default function NotFound() {
  return (
    <div className="-mt-3 lg:-mt-5">
      <NotFoundStone className="min-h-[calc(100svh-9rem)] rounded-2xl" message="There is nothing at this address but rock. Chip away at it if you like, or head back up.">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="py-1 underline-offset-4 hover:underline">{l.label}</Link>
        ))}
      </NotFoundStone>
    </div>
  );
}
