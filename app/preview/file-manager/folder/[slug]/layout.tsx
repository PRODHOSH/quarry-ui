import { FOLDERS } from "@/lib/file-manager/data";

/** The pages to build ahead of time. The page itself is a file people install, so this lives beside it. */
export const generateStaticParams = () => FOLDERS.map((f) => f.slug).map((slug) => ({ slug }));

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
