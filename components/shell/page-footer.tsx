import Link from "next/link";
import { CONTACT_EMAIL, SOCIAL } from "@/lib/site";

const A = "tap inline-block py-1 transition-colors hover:text-foreground";

/** The small print, at the end of every page instead of inside the navigation. */
export function PageFooter() {
  return (
    <footer className="flex flex-col gap-3 border-t py-6 text-[0.8125rem] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <p>Quarry UI is free and open source.</p>
      <ul className="flex flex-wrap items-center gap-x-5">
        <li><a href={SOCIAL.github} target="_blank" rel="noreferrer" className={A}>GitHub</a></li>
        {process.env.NEXT_PUBLIC_X_URL && <li><a href={SOCIAL.x} target="_blank" rel="noreferrer" className={A}>X</a></li>}
        <li><a href={`mailto:${CONTACT_EMAIL}`} className={A}>Contact</a></li>
        <li><Link href="/waitlist" className={A}>Pro waitlist</Link></li>
        <li><Link href="/terms" className={A}>Terms</Link></li>
        <li><Link href="/privacy" className={A}>Privacy</Link></li>
      </ul>
    </footer>
  );
}
