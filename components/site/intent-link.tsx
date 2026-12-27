"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * A link that loads its page when you reach for it. Loading every page a long list
 * shows would cost far more than anybody asked for.
 */
export function IntentLink(props: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [near, setNear] = useState(false);
  const reach = () => setNear(true);
  return <Link {...props} prefetch={near ? true : false} onPointerEnter={reach} onTouchStart={reach} onFocus={reach} />;
}
