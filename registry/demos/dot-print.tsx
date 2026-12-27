"use client";

import { type ComponentProps, useState } from "react";
import { DotPrint } from "../quarry/dot-print";

const PRINTS = [
  { name: "Octopus", paper: "#f6b6d2", ink: "#34105c" },
  { name: "Nautilus", paper: "#cfe85c", ink: "#0c3a2c" },
  { name: "Seahorse", paper: "#ff7d4f", ink: "#24103a" },
];

/** Three prints on coloured paper. A click pulls the next one. */
function DotPrintDemo(props: Partial<ComponentProps<typeof DotPrint>>) {
  const [at, setAt] = useState(0), { paper, ink } = PRINTS[at];
  return (
    <div className="flex h-[50rem] max-h-[130cqw] min-h-[30rem] w-full flex-col transition-colors duration-500" style={{ backgroundColor: paper, color: ink }}>
      <DotPrint src={PRINTS.map((p) => `/demo/print-${p.name.toLowerCase()}.webp`)} alt={PRINTS[at].name} index={at} fit="contain" cell={8} angle={45} ink={ink} {...props} className="mt-6 w-full flex-1" />
      <div role="group" aria-label="Pick a print" className="flex justify-center gap-2 py-6">
        {PRINTS.map((p, i) => (
          <button key={p.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="cursor-pointer rounded-full border-[1.5px] border-current px-4 py-2 text-sm font-medium outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-current" style={i === at ? { backgroundColor: ink, borderColor: ink, color: paper } : undefined}>
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export default DotPrintDemo;
