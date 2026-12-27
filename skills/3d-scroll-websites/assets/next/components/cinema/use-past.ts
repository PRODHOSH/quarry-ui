"use client";

import { useEffect, useState } from "react";

/** True once the element with this id has scrolled up to the top of the window. Used to give a nav its background. */
export function usePast(id: string, offset = 80) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = document.getElementById(id);
    if (!el) return;
    const check = () => setPast(el.getBoundingClientRect().top <= offset);
    check();
    // A scroll listener, not an observer: jumping from the top to the bottom of the page never "meets" the element.
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => { window.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
  }, [id, offset]);
  return past;
}
