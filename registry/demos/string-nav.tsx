"use client";

import { useState, type ComponentProps } from "react";
import { StringNav } from "../quarry/string-nav";

const LINKS = ["Guitars", "Workshop", "Lessons", "Journal"].map((label) => ({ label, href: `#${label.toLowerCase()}` }));

export default function Demo(props: Partial<ComponentProps<typeof StringNav>>) {
  const [at, setAt] = useState(1);
  return (
    <div className="@container relative isolate flex min-h-[36rem] w-full flex-col overflow-hidden bg-[#17372f] px-[4cqw] pt-4 text-[#f6ead2]">
      {/* The sound hole of a guitar, inlaid ring by ring. */}
      <div aria-hidden className="absolute -bottom-[16cqw] -right-[9cqw] -z-10 size-[54cqw] rounded-full max-sm:-bottom-[30cqw] max-sm:size-[90cqw]" style={{ background: "radial-gradient(circle,#0a1c18 0 44%,#ff9d3c 44.2% 45%,transparent 45.2% 47%,#f6ead2 47.2% 47.7%,transparent 48% 60%,#f6ead2 60.2% 60.7%,transparent 61% 63%,#ff9d3c 63.2% 64%,transparent 64.2%)" }}>
        <div className="size-full rounded-full" style={{ background: "repeating-conic-gradient(#f6ead2 0 2.5deg,#c9582f 2.5deg 5deg,#17372f 5deg 7.5deg)", mask: "radial-gradient(circle,transparent 48.6%,#000 48.8% 59.4%,transparent 59.6%)" }} />
      </div>
      <StringNav
        links={LINKS}
        active={at}
        onSelect={setAt}
        accent="#ff9d3c"
        brand={<a href="#home" className="font-[family-name:var(--font-shrikhand)] text-2xl">Mandola</a>}
        action={<a href="#visit" className="rounded-full bg-[#f6ead2] px-5 py-2.5 text-sm font-medium text-[#17372f] transition-[scale] duration-150 active:scale-[.97]">Visit us</a>}
        {...props}
      />
      <h2 className="mt-auto pb-[4cqw] font-[family-name:var(--font-shrikhand)] text-[clamp(3rem,12cqw,11rem)] leading-[.95]">
        Strung
        <br />
        by hand
      </h2>
    </div>
  );
}
