import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

const RULES = `Content-Signal: search=yes, ai-input=yes
Allow: /
Disallow: /api/`;

/** The crawlers that decide whether AI search can quote a page. Named so that nobody has to guess whether they may. */
const AI = ["OAI-SearchBot", "ChatGPT-User", "GPTBot", "Claude-SearchBot", "Claude-User", "ClaudeBot", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "CCBot"];

/**
 * Demo pages and saved items are open to crawlers on purpose. They carry a noindex, and a crawler has to be able to read
 * a page to see it.
 */
const body = `# ${SITE_NAME}. Everything here is free and open source, and you are welcome to read it.
# Every page also exists as Markdown: add .md to its address.
# Overview for language models: ${SITE_URL}/llms.txt
# Everything in one file: ${SITE_URL}/llms-full.txt

User-agent: *
${RULES}

${AI.map((a) => `User-agent: ${a}`).join("\n")}
${RULES}

Sitemap: ${SITE_URL}/sitemap.xml
`;

export const GET = () => new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
