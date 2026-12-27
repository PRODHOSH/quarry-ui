"use client";

import { useState, type ComponentProps } from "react";
import { KolamMark } from "../quarry/kolam-mark";

const PEOPLE = [
  ["Meera Krishnan", "Moved the launch to Thursday"],
  ["Tomas Reyes", "Left four notes on the menu"],
  ["Anjali Bose", "Signed the lease"],
  ["Yuki Tanaka", "Sent the new drawings"],
  ["Sam Okafor", "Is on holiday until Monday"],
];

export default function Demo(props: Partial<ComponentProps<typeof KolamMark>>) {
  const [name, setName] = useState("Quarry");
  return (
    <div className="@container flex min-h-[36rem] w-full self-stretch bg-[#f4ecdf] text-[#2a1a14]">
      <div className="m-auto grid w-full max-w-4xl items-center gap-10 p-6 @3xl:grid-cols-[1.1fr_1fr] @3xl:gap-16">
        <div className="mx-auto w-full max-w-sm">
          <KolamMark key={name} size={7} draw="appear" {...props} name={name || " "} className="w-full rounded-3xl" />
          <label className="mt-5 block text-sm">
            Type a name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className="mt-1.5 block w-full rounded-xl border border-[#2a1a14]/25 bg-white/60 px-4 py-3 text-base" />
          </label>
        </div>
        <ul className="space-y-1">
          {PEOPLE.map(([who, what]) => (
            <li key={who}>
              <a href="#" className="flex items-center gap-4 rounded-2xl p-2.5 transition-colors hover:bg-[#2a1a14]/6">
                <KolamMark name={who} className="w-14" />
                <span><b className="block font-semibold">{who}</b><span className="text-sm opacity-75">{what}</span></span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
