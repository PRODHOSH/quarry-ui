import { WaitlistForm } from "@/components/landing/waitlist-form";
import { PictureCard } from "@/components/site/picture-card";

/** The waiting list for the paid part of the library. */
export function ComingSoon() {
  return (
    <PictureCard picture="/backgrounds/living/steel.webp" tall>
      <h1 className="text-balance text-[2.125rem] font-medium leading-[1.08] tracking-[-0.03em] sm:text-[2.875rem]">Quarry Pro is being built</h1>
      <p className="mt-3 max-w-md text-pretty leading-relaxed text-muted-foreground">Larger components and more templates, for a single payment. Everything that is free today stays free. Leave your email and we will write once, when it opens.</p>
      <div id="waitlist" className="mt-8 scroll-mt-24">
        <WaitlistForm />
      </div>
    </PictureCard>
  );
}
