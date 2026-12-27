import { CONTENT } from "@/lib/lms/data";
import { MADE_UP } from "@/app/preview/made-up";

/** The pages to build ahead of time. The page itself is a file people install, so this lives beside it. */
export const generateStaticParams = () => [...CONTENT.map((c) => c.id), MADE_UP].map((id) => ({ id }));

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
