"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * A link that loads its page when you reach for it. Item pages carry their whole source, so loading every one a long
 * list shows would cost megabytes that nobody asked for.
 */
export function IntentLink(props: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [near, setNear] = useState(false);
  const reach = () => setNear(true);
  return <Link {...props} prefetch={near ? true : false} onPointerEnter={reach} onTouchStart={reach} onFocus={reach} />;
}
