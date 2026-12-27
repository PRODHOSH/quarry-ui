import { graphOf } from "@/lib/pages";

/** Tells search engines what a page is. Everything in it is also visible on the page. */
export const JsonLd = ({ path }: { path: string }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graphOf(path)).replace(/</g, "\\u003c") }} />;
