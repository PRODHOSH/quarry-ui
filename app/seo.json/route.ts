import { datesOf, getPages, hashOf } from "@/lib/pages";

export const dynamic = "force-static";

/** The page list for scripts/make-seo.mjs, which turns it into files and then takes this one away. */
export const GET = () => Response.json(getPages().map(({ path, map, heading, title, description, images, film, share, markdown, ...p }) => ({ path, map, heading, title, description, images, film, share, markdown, hash: hashOf({ path, ...p } as never), ...datesOf({ path, ...p } as never) })));
