import { highlight } from "@/lib/highlight";
import { getFiles, getItem, getItems } from "@/lib/registry";

export const dynamic = "force-static";
export const dynamicParams = false;

/** One coloured source file as a piece of HTML. The item pages fetch it when someone looks at the code, so the pages stay light. */
export const generateStaticParams = () => getItems().flatMap((i) => i.files.map((_, n) => ({ name: i.name, file: String(n) })));

export async function GET(_: Request, { params }: { params: Promise<{ name: string; file: string }> }) {
  const { name, file } = await params;
  const item = getItem(name), one = item && getFiles(item)[Number(file)];
  if (!one) return new Response("Not found", { status: 404 });
  return new Response(await highlight(one.code.trim(), one.path.endsWith(".css") ? "css" : "tsx"), { headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" } });
}
