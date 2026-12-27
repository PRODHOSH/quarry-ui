"use client";

import { type ComponentType } from "react";
import { AsciiLagoon } from "../quarry/ascii-lagoon";

/** Wraps a background so the preview shows a headline over it and passes the live controls through. */
const over = (title: string, hint: string) => (
  <div className="text-center">
    <p className="font-label text-xs uppercase tracking-[0.3em] text-muted-foreground">{hint}</p>
    <h3 className="mt-3 text-balance px-6 text-4xl font-medium tracking-tight sm:text-6xl">{title}</h3>
  </div>
);

const bg = (C: ComponentType<Record<string, unknown>>, title: string, hint: string) =>
  function BackgroundDemo(props: Record<string, unknown>) {
    return <C {...props} className="h-[34rem]">{over(title, hint)}</C>;
  };

const Demo = bg(AsciiLagoon as ComponentType<Record<string, unknown>>, "What is on your mind?", "A calm lagoon");
export default Demo;
