"use client";

import { useState, type ComponentProps } from "react";
import { PaperShredder } from "../quarry/paper-shredder";

const NOTES = [
  { id: 1, from: "The landlord", title: "Rent goes up in March", text: "Dear tenant, as you will no doubt be delighted to hear, the rent is going up again.", tint: "#fffdf6" },
  { id: 2, from: "Gym", title: "We miss you", text: "It has been 214 days. Your towel is still here. So is your membership.", tint: "#ffe3d6" },
  { id: 3, from: "Dentist", title: "Time for a check-up", text: "Please bring your teeth to 14 Mill Lane on Tuesday at 8.10 in the morning.", tint: "#dcebf7" },
];

export default function Demo(props: Partial<ComponentProps<typeof PaperShredder>>) {
  const [notes, setNotes] = useState(NOTES);
  const [gone, setGone] = useState(0);
  return (
    <div className="flex min-h-[38rem] w-full self-stretch overflow-hidden bg-[#b9472c] text-[#231a14]">
      <div className="m-auto w-full max-w-lg p-6">
        {notes.map((n) => (
          <PaperShredder key={n.id} {...props} gone={gone === n.id} onGone={() => setNotes((all) => all.filter((x) => x.id !== n.id))} className="mb-4">
            <article className="p-5 shadow-[0_8px_14px_-8px_rgb(0_0_0/50%)]" style={{ background: n.tint }}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm">{n.from}</p>
                  <h3 className="text-2xl font-semibold tracking-tight">{n.title}</h3>
                </div>
                <button type="button" onClick={() => setGone(n.id)} className="rounded-full bg-[#231a14] px-4 py-2 text-sm font-medium text-white transition-transform duration-100 active:scale-95">Shred</button>
              </div>
              <p className="mt-2 max-w-[42ch] text-[0.95rem] leading-relaxed">{n.text}</p>
            </article>
          </PaperShredder>
        ))}
        {!notes.length && (
          <p className="text-center text-white">
            <b className="block text-4xl font-semibold tracking-tight">All dealt with</b>
            <button type="button" onClick={() => (setNotes(NOTES), setGone(0))} className="mt-4 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-[#231a14]">More post</button>
          </p>
        )}
      </div>
    </div>
  );
}
