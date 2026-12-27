"use client";

import type { ComponentProps } from "react";
import { LockCode } from "../quarry/lock-code";

export default function Demo(props: Partial<ComponentProps<typeof LockCode>>) {
  const length = props.length ?? 6;
  const code = "271828".slice(0, length);
  return (
    <div className="flex min-h-[36rem] w-full self-stretch bg-[#1f4a3d] text-[#f4ecd8]">
      <div className="m-auto w-full max-w-xl p-6 text-center">
        <LockCode label={`Your ${length} numbers`} engraving="ALDER & SON" onComplete={(typed) => typed === code} {...props} className="mx-auto" />
        <h2 className="mt-2 text-3xl font-semibold tracking-tight">Check your email</h2>
        <p className="mx-auto mt-2 max-w-[34ch]">We sent {length} numbers to ines@example.com. Here they are again: {code}.</p>
      </div>
    </div>
  );
}
