export const SITE_NAME = "Quarry UI";
export const SITE_TAGLINE = "Free, open source UI components and templates";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://quarryui.tech";

export const registryUrl = (name: string) => `${SITE_URL}/r/${name}.json`;

export const PACKAGE_MANAGERS = {
  npm: (name: string) => `npx shadcn@latest add ${registryUrl(name)}`,
  pnpm: (name: string) => `pnpm dlx shadcn@latest add ${registryUrl(name)}`,
  yarn: (name: string) => `yarn dlx shadcn@latest add ${registryUrl(name)}`,
  bun: (name: string) => `bunx --bun shadcn@latest add ${registryUrl(name)}`,
} as const;

/** The short name. After setting it up once, people can install @quarry/pull-cord without the long address. */
export const NAMESPACE = "@quarry";
export const NAMESPACE_SETUP = `npx shadcn@latest registry add "${NAMESPACE}=${SITE_URL}/r/{name}.json"`;

export const openInV0 = (name: string) => `https://v0.dev/chat/api/open?url=${encodeURIComponent(registryUrl(name))}`;

export type PackageManager = keyof typeof PACKAGE_MANAGERS;

export const SOCIAL = {
  github: process.env.NEXT_PUBLIC_GITHUB_URL ?? "https://github.com/PRODHOSH/quarry-ui",
  x: process.env.NEXT_PUBLIC_X_URL ?? "https://x.com",
};

/** Who made this. */
export const MAKER = { name: "Prodhosh", url: "https://github.com/PRODHOSH" };

/** Where a browser remembers that its owner turned analytics off. */
export const ANALYTICS_OFF = "quarry-analytics-off";

export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hello@prodhosh.me";
