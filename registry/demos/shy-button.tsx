"use client";

import { useState, type ComponentProps } from "react";
import { ShyButton } from "../quarry/shy-button";

const field = "mt-1.5 block w-full rounded-2xl border-2 border-[#1d2b1f]/20 bg-white px-4 py-3 text-base transition-colors focus:border-[#1d2b1f]";

export default function Demo(props: Partial<ComponentProps<typeof ShyButton>>) {
  const [sent, setSent] = useState("");
  return (
    <div className="flex min-h-[36rem] w-full self-stretch bg-[#ffd84d] text-[#1d2b1f]">
      <form
        className="m-auto w-full max-w-md p-6"
        onSubmit={(e) => {
          e.preventDefault();
          setSent(String(new FormData(e.currentTarget).get("name")).split(" ")[0]);
        }}
      >
        <h2 className="text-4xl font-bold tracking-tight">Come to supper</h2>
        <p className="mt-2">Saturday at seven. There will be frogs in the pond and soup on the table.</p>
        <label className="mt-6 block text-sm font-medium">Your name<input name="name" required autoComplete="off" className={field} /></label>
        <label className="mt-4 block text-sm font-medium">Your email<input name="email" type="email" required autoComplete="off" className={field} /></label>
        <div className="mt-8 text-center">
          <ShyButton {...props}>{sent ? `See you, ${sent}` : "Save me a seat"}</ShyButton>
        </div>
      </form>
    </div>
  );
}
