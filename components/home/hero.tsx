"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ComponentType } from "react";
import { CopyButton } from "@/components/site/copy-button";
import { PACKAGE_MANAGERS } from "@/lib/site";
import { cn } from "@/lib/utils";

type Live = ComponentType<{ look?: string; from?: string; className?: string }>;
const live = (load: () => Promise<unknown>) => dynamic(load as () => Promise<Live>, { ssr: false });

/** Each scene is a component from the library, running for real. */
const SCENES = [
  { name: "alpine-chapel", title: "Alpine Chapel", still: "chapel", look: "golden", at: "64% 58%", Scene: live(() => import("@/registry/quarry/alpine-chapel").then((m) => m.AlpineChapel)) },
  { name: "petal-light", title: "Petal Light", still: "petal", look: "coral", at: "50% 50%", Scene: live(() => import("@/registry/quarry/petal-light").then((m) => m.PetalLight)) },
  { name: "steel-ribbon", title: "Steel Ribbon", still: "steel", look: "midnight", at: "50% 50%", Scene: live(() => import("@/registry/quarry/steel-ribbon").then((m) => m.SteelRibbon)) },
  { name: "dark-bouquet", title: "Dark Bouquet", still: "bouquet", look: "coral", at: "50% 50%", Scene: live(() => import("@/registry/quarry/dark-bouquet").then((m) => m.DarkBouquet)) },
  { name: "liquid-chrome", title: "Liquid Chrome", still: "chrome", look: "ultraviolet", at: "50% 50%", Scene: live(() => import("@/registry/quarry/liquid-chrome").then((m) => m.LiquidChrome)) },
];

/** The first thing people see: a scene from the library, with the line that installs it. */
export function HomeHero() {
  const [at, setAt] = useState(0);
  const [ready, setReady] = useState("");
  const scene = SCENES[at];
  const command = PACKAGE_MANAGERS.npm(scene.name);

  // The still shows first. The moving version joins once its pictures are here, so it never starts empty.
  useEffect(() => {
    let current = true;
    const load = (file: string) => {
      const img = new window.Image();
      img.src = `/backgrounds/living/${file}.webp`;
      return img.decode();
    };
    Promise.all([load(scene.still), load(`${scene.still}-map`)]).then(() => current && setReady(scene.name), () => {});
    return () => {
      current = false;
    };
  }, [scene]);

  return (
    <section aria-label="Introduction" className="relative isolate flex min-h-[min(40rem,calc(100svh-13rem))] flex-col justify-between overflow-hidden rounded-2xl bg-[#101216] p-5 text-white sm:p-8 lg:p-12">
      <Image src={`/backgrounds/living/${scene.still}.webp`} alt="" fill preload={at === 0} sizes="(min-width: 1600px) 1520px, 100vw" className="-z-20 object-cover" style={{ objectPosition: scene.at }} />
      {ready === scene.name && (
        <div key={scene.name} className="scene-in absolute inset-0 -z-10">
          <scene.Scene look={scene.look} from="/backgrounds/living/" className="size-full" />
        </div>
      )}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(6_8_12/62%),rgb(6_8_12/30%)_42%,transparent_72%),linear-gradient(0deg,rgb(6_8_12/60%),transparent_38%)] max-sm:bg-[linear-gradient(180deg,rgb(6_8_12/66%),rgb(6_8_12/45%)_45%,transparent_62%,rgb(6_8_12/70%))]" />

      <div className="max-w-2xl pt-4 lg:pt-8">
        <h1 className="text-balance text-[2.75rem] font-medium leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-7xl">Moving parts for React websites</h1>
        <p className="mt-5 max-w-md text-pretty text-base leading-relaxed text-white/85 sm:text-lg">Components, templates and live backgrounds. Copy one into your project and the code is yours to change.</p>
        <div className="mt-8 flex flex-wrap gap-2.5">
          <Link href="/templates" className="inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-medium text-black transition-colors hover:bg-white/85">See the templates</Link>
          <Link href="/components" className="inline-flex h-11 items-center rounded-full border border-white/30 bg-black/25 px-5 text-sm font-medium transition-colors hover:bg-black/45">Browse components</Link>
        </div>
      </div>

      <div className="mt-16 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 lg:max-w-xl">
          <p className="text-sm">
            <Link href={`/backgrounds/${scene.name}`} className="font-medium underline-offset-4 hover:underline">{scene.title}</Link>
            <span className="text-white/75"> is running behind this text</span>
          </p>
          <div className="mt-2 flex h-11 items-center gap-2 rounded-lg border border-white/20 bg-black/50 pl-4 pr-1.5">
            <code className="min-w-0 flex-1 truncate font-mono text-[0.8125rem] text-white/90">{command}</code>
            <CopyButton value={command} label="Copy" className="h-8 text-white/85 hover:bg-white/15 hover:text-white" />
          </div>
        </div>
        <ul className="flex gap-2" aria-label="Choose a scene">
          {SCENES.map((s, i) => (
            <li key={s.name}>
              <button
                type="button"
                onClick={() => setAt(i)}
                aria-pressed={i === at}
                aria-label={s.title}
                title={s.title}
                className={cn("relative block h-11 w-14 overflow-hidden rounded-lg border-2 transition-[border-color,opacity] sm:w-[4.5rem]", i === at ? "border-white" : "border-white/20 opacity-80 hover:border-white/60 hover:opacity-100")}
              >
                <Image src={`/backgrounds/living/${s.still}.webp`} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
