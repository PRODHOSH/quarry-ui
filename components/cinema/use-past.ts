"use client";

import { useEffect, useState } from "react";

/** True once the element with this id has scrolled up to the top of the window. Used to give a nav its background. */
export function usePast(id: string, offset = 80) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = document.getElementById(id);
    if (!el) return;
    const check = () => setPast(el.getBoundingClientRect().top <= offset);
    const io = new IntersectionObserver(check, { rootMargin: `0px 0px -${Math.max(0, window.innerHeight - offset)}px 0px` });
    io.observe(el);
    return () => io.disconnect();
  }, [id, offset]);
  return past;
}
