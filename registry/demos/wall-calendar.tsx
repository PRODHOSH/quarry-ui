"use client";

import { useState, type ComponentProps } from "react";
import { WallCalendar, type Dates } from "../quarry/wall-calendar";

const PICTURES = ["1036", "29", "17", "1039", "1018", "15", "1050", "37", "28", "1043", "11", "1015"].map((n) => `/demo/p${n}.jpg`);
const TAKEN = ["2027-05-04", "2027-05-05", "2027-05-06", "2027-05-29", "2027-05-30", "2027-06-11", "2027-06-12"];
const day = (d: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(d));

export default function Demo(props: Partial<ComponentProps<typeof WallCalendar>>) {
  const [stay, setStay] = useState<Dates>({ from: "2027-05-13", to: "2027-05-19" });
  const nights = stay.to ? Math.round((Date.parse(stay.to) - Date.parse(stay.from)) / 864e5) : 0;
  return (
    <div className="@container flex min-h-[46rem] w-full self-stretch overflow-hidden bg-[#7f9a94] text-[#12201d]">
      <div className="m-auto grid w-full max-w-5xl items-center gap-10 px-4 py-12 @3xl:grid-cols-[1fr_26rem] @3xl:gap-16 @3xl:px-10">
        <div className="order-2 @3xl:order-1">
          <h2 className="max-w-[10ch] text-5xl font-semibold leading-[0.95] tracking-[-0.04em] @3xl:text-7xl">When are you coming?</h2>
          <p className="mt-5 max-w-[32ch] text-lg" aria-live="polite">{stay.to ? `${day(stay.from)} to ${day(stay.to)}.` : `From ${day(stay.from)}. Now pick the day you leave.`}</p>
          <p className="mt-6 text-2xl font-semibold tabular-nums">{nights ? `${nights} ${nights === 1 ? "night" : "nights"}, £${nights * 95}` : "\u00a0"}</p>
        </div>
        <WallCalendar mode="range" min="2027-01-04" pictures={PICTURES} isOff={(d) => TAKEN.includes(d)} {...props} value={stay} onChange={setStay} className="order-1 mx-auto @3xl:order-2" />
      </div>
    </div>
  );
}
