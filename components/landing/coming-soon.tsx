import Image from "next/image";
import { WaitlistForm } from "@/components/landing/waitlist-form";

/** The waiting list for the paid part of the library. */
export function ComingSoon() {
  return (
    <section className="grid overflow-hidden rounded-2xl border lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:min-h-[36rem]">
        <h1 className="text-balance text-[2.25rem] font-medium leading-[1.05] tracking-[-0.03em] sm:text-5xl">Quarry Pro is being built</h1>
        <p className="mt-4 max-w-md text-pretty leading-relaxed text-muted-foreground">Larger components and more templates, for a single payment. Everything that is free today stays free. Leave your email and we will write once, when it opens.</p>
        <div id="waitlist" className="mt-8 scroll-mt-24">
          <WaitlistForm />
        </div>
      </div>
      <div className="relative min-h-60 max-lg:order-first">
        <Image src="/backgrounds/living/steel.webp" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
      </div>
    </section>
  );
}
