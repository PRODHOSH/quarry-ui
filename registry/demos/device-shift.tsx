"use client";

import type { ComponentProps } from "react";
import { DeviceShift } from "../quarry/device-shift";

const STAYS = [
  ["/demo/p1018.jpg", "The upper hut", "Sleeps four", "£140"],
  ["/demo/p11.jpg", "Writer's room", "Sleeps two", "£95"],
  ["/demo/p1036.jpg", "The lookout", "Sleeps two", "£110"],
];

/** A small page that is laid out for whatever it is on. */
function Page() {
  return (
    <div className="flex h-full flex-col bg-[#f6f1e7] text-[#22281f]">
      <header className="flex items-center justify-between px-7 pb-4 pt-16 @3xl:px-12 @3xl:pt-8">
        <b className="text-2xl font-semibold tracking-tight">Fellside</b>
        <nav className="hidden gap-8 text-base @3xl:flex"><span>Stays</span><span>Walks</span><span>Kitchen</span><span>Find us</span></nav>
        <span className="rounded-full bg-[#22281f] px-5 py-2.5 text-base text-[#f6f1e7]">Book</span>
      </header>
      <div className="grid min-h-0 flex-1 content-start gap-6 @3xl:content-stretch px-7 @3xl:grid-cols-[1fr_1.3fr] @3xl:gap-10 @3xl:px-12 @3xl:pt-6">
        <div className="@3xl:self-center">
          <h1 className="text-[3.2rem] font-semibold leading-[0.95] tracking-[-0.045em] @5xl:text-[5.2rem]">Wake up above the clouds</h1>
          <p className="mt-4 text-lg opacity-80 @5xl:text-xl">Three small houses on one big hill, two hours from anywhere with a car park.</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={STAYS[0][0]} alt="" className="h-56 w-full rounded-3xl object-cover @3xl:h-full @3xl:min-h-0" />
      </div>
      <div className="grid gap-4 px-7 pb-8 pt-6 @3xl:grid-cols-3 @3xl:px-12">
        {STAYS.map(([, name, note, price], i) => (
          <div key={name} className={`flex items-center justify-between rounded-2xl bg-white p-5 ${i > 1 ? "hidden @3xl:flex" : ""}`}>
            <span><b className="block text-xl font-semibold">{name}</b><span className="opacity-70">{note}</span></span>
            <span className="text-xl font-semibold">{price}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Demo(props: Partial<ComponentProps<typeof DeviceShift>>) {
  return (
    <div className="flex min-h-[40rem] w-full self-stretch items-center overflow-hidden bg-[#c9d3bd] px-4 py-8 text-[#22281f]">
      <DeviceShift {...props}><Page /></DeviceShift>
    </div>
  );
}
