"use client";

import type { ComponentProps, CSSProperties } from "react";
import { ReceiptBuilder } from "../quarry/receipt-builder";

const ITEMS = [
  { id: "site", name: "One website", note: "Up to twenty pages, your own address", price: 18 },
  { id: "shop", name: "A shop on it", note: "No cut of what you sell", price: 12 },
  { id: "post", name: "A newsletter", note: "Two thousand readers", price: 9 },
  { id: "help", name: "A person to call", note: "Weekdays, answered in two rings", price: 15 },
];

export default function Demo(props: Partial<ComponentProps<typeof ReceiptBuilder>>) {
  return (
    <div className="w-full bg-[#f3d9d2] px-[5cqw] py-[clamp(3rem,7cqw,6rem)] text-[#321510]" style={{ "--till-ground": "#f3d9d2", "--receipt-font": "var(--font-caprasimo)" } as CSSProperties}>
      <ReceiptBuilder shop="Corner Store" lines={["12 Mill Lane", "Open whenever you are"]} items={ITEMS} start={["site"]} {...props} />
    </div>
  );
}
