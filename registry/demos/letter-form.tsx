"use client";

import type { ComponentProps } from "react";
import { LetterForm, LetterLine } from "../quarry/letter-form";

export default function Demo(props: Partial<ComponentProps<typeof LetterForm>>) {
  return (
    <div className="grid w-full place-items-center bg-[#8fa58b] px-5 py-[clamp(3rem,8cqw,7rem)]">
      <LetterForm greeting="Dear Quarry," onSend={() => new Promise((r) => setTimeout(r, 900))} className="font-[family-name:var(--font-instrument)] [&_input]:font-[family-name:var(--font-pen)] [&_input]:text-[1.25em] [&_textarea]:font-[family-name:var(--font-pen)] [&_textarea]:text-[1.25em]" {...props}>
        <p>
          My name is <LetterLine name="name" label="Your name" hint="your name" required /> and I would like to talk about <LetterLine name="topic" label="What it is about" hint="a small idea" required />.
        </p>
        <LetterLine name="message" label="Your message" hint="It goes something like this..." long />
        <p>
          Write back to me at <LetterLine name="email" type="email" label="Your email" hint="your email" required />.
        </p>
      </LetterForm>
    </div>
  );
}
