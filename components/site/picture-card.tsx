import type { ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

/** Words on one side, a painting on the other. The saved page and the waiting list share it, and the sign in box has the same shape. */
export function PictureCard({ picture, tall, className, children }: { picture: string; /** For a page that is nothing but this card. */ tall?: boolean; className?: string; children: ReactNode }) {
  return (
    <section className={cn("grid overflow-hidden rounded-2xl bg-card md:grid-cols-2", className)}>
      <div className={cn("flex flex-col justify-center px-6 py-9 sm:px-10", tall ? "lg:min-h-[36rem]" : "md:min-h-[24rem]")}>{children}</div>
      <div className="relative min-h-52 max-md:order-first">
        <Image src={picture} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
      </div>
    </section>
  );
}
