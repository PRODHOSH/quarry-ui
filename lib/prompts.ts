import { registryUrl } from "@/lib/site";
import type { RegistryItem } from "@/lib/registry-types";

export type AgentId =
  | "default"
  | "claude-code"
  | "codex"
  | "cursor"
  | "v0"
  | "lovable"
  | "bolt"
  | "replit";

export const AGENTS: { id: AgentId; label: string; hint: string }[] = [
  { id: "claude-code", label: "Claude Code", hint: "Runs the CLI for you" },
  { id: "codex", label: "Codex", hint: "Runs the CLI for you" },
  { id: "cursor", label: "Cursor", hint: "Agent mode with terminal" },
  { id: "v0", label: "v0", hint: "Paste the source" },
  { id: "lovable", label: "Lovable", hint: "Paste the source" },
  { id: "bolt", label: "bolt.new", hint: "Paste the source" },
  { id: "replit", label: "Replit", hint: "Agent with a shell" },
];

type Context = { item: RegistryItem; source: string };

const UTILS = `import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}`;

const npmPackages = ({ item }: Context) =>
  [...item.dependencies, "clsx", "tailwind-merge"].join(" ");

/** Does the file bring colours of its own, such as a painted scene, or does it only read the theme? */
const ownColours = (source: string) => /#[0-9a-f]{3,8}\b|\brgba?\(|\boklch\(|\bvec3\(/i.test(source);

const themeNote = ({ item, source }: Context) =>
  `${
    ownColours(source)
      ? "It has a look of its own, so its colours are part of the design. Change them through its props where it has them, and leave the project's theme alone."
      : "It is styled only with shadcn theme tokens, so it follows the project's light and dark theme. Do not hardcode colors."
  }${
    item.meta.stage === "fill" ? " It is fluid width and fills its parent." : ""
  }`;

const usageBlock = (item: RegistryItem) => "```tsx\n" + item.docs + "\n```";

const cliPrompt = (ctx: Context, agentNote: string) => {
  const { item } = ctx;
  return `Add the "${item.title}" component from Quarry UI to this project.

${item.description}

Steps
1. Confirm this is a React project with Tailwind CSS. If there is no components.json, run \`npx shadcn@latest init\` first and accept the defaults.
2. Install the component with the shadcn CLI:
   npx shadcn@latest add ${registryUrl(item.name)}
   Use this project's package manager if it is not npm. The command copies the source into the components folder and installs: ${npmPackages(ctx)}.
3. Import and render it where it fits:

${usageBlock(item)}

Notes
- ${themeNote(ctx)}
- Adjust it with the className prop. Do not rewrite its internals.
- ${agentNote}
- When finished, run a type check and tell me which files changed.`;
};

const sourcePrompt = (ctx: Context, intro: string, extra = "") => {
  const { item, source } = ctx;
  return `${intro}

Component: ${item.title}
${item.description}

1. Install these npm packages: ${npmPackages(ctx)}
2. If the project has no src/lib/utils.ts (or lib/utils.ts), create it with:

\`\`\`ts
${UTILS}
\`\`\`

3. Create components/${item.name}.tsx (use src/components if the project uses src) with exactly this code:

\`\`\`tsx
${source.trim()}
\`\`\`

4. Use it like this:

${usageBlock(item)}

Notes
- ${themeNote(ctx)}
- Keep the "@/lib/utils" import working with the project's path alias.${extra ? `\n- ${extra}` : ""}`;
};

const templatePrompt = ({ item }: Context) => {
  const files = item.files.map((f) => `- ${f.target ?? f.path}`).join("\n");
  const film = item.meta.tags?.includes("Scroll film");
  const theme = film ? "The template brings its own colours and fonts, so leave the theme alone. Start" : "Make sure the theme has the tokens the template uses (destructive and chart-1 to chart-5 besides the usual ones). Then start";
  const state = film
    ? `To host the pictures yourself, download every file listed in lib/${item.name}/assets.ts from the address there into public/films/${item.name}, then set ASSETS to "/films/${item.name}".\n- If you edit the film, keep its reduced motion and no-WebGL fallbacks.`
    : "Everything runs on local state. Replace the state in the store file under lib/ with calls to your own API.\n- Do not rename the route folder, the template builds its links from it.";
  // The first paragraph of the docs repeats the steps. For a website, the rest says where everything lives.
  const notes = film ? item.docs.split("\n\n").slice(1).join("\n- ") : item.docs.split("\n").slice(-1)[0];
  const packages = `${item.dependencies.join(", ")}${film ? " (and @types/three for development)" : ""}`;
  return `Add the "${item.title}" ${film ? "website" : "app"} template from Quarry UI to this Next.js project.

${item.description}

Steps
1. Confirm this is a Next.js project using the App Router, Tailwind CSS and shadcn/ui. If there is no components.json, run \`npx shadcn@latest init\` first.
2. Install the template with the shadcn CLI:
   npx shadcn@latest add ${registryUrl(item.name)}
   It installs ${item.files.length} files and the packages ${packages}. If the CLI cannot run, fetch ${registryUrl(item.name)} and create each file at its "target" path with the content in the JSON.
3. These files are created:

${files}

4. ${theme} the dev server and open ${item.meta.route ?? ""}.

Notes
- ${notes}
- ${state}
- When finished, run a type check and tell me which files were added.`;
};

export function buildPrompt(agent: AgentId, ctx: Context): string {
  if (ctx.item.categories.includes("templates")) return templatePrompt(ctx);
  switch (agent) {
    case "claude-code":
      return cliPrompt(
        ctx,
        "If you need to confirm placement, check the existing page structure first and ask me only if it is still unclear."
      );
    case "codex":
      return cliPrompt(
        ctx,
        "Follow the conventions in AGENTS.md if the repository has one, and keep the change limited to this component."
      );
    case "cursor":
      return cliPrompt(
        ctx,
        "Reference @components.json and an existing component for import and file naming conventions. If the terminal is unavailable, fetch " +
          registryUrl(ctx.item.name) +
          " and create the file from its content."
      );
    case "replit":
      return cliPrompt(
        ctx,
        "If the shadcn CLI cannot run in this environment, install the packages with the package manager and create the file from the registry JSON at " +
          registryUrl(ctx.item.name) +
          "."
      );
    case "v0":
      return sourcePrompt(
        ctx,
        `Add this Quarry UI component to the current design. Keep it exactly as written and compose it into the page I describe next.`,
        "v0 already uses shadcn tokens, so no extra theme setup is needed."
      );
    case "lovable":
      return sourcePrompt(
        ctx,
        `Add this Quarry UI component to the project. Do not restyle it, just place it where it belongs.`,
        "Lovable projects already ship shadcn tokens in index.css and tailwind.config, so the classes resolve without changes."
      );
    case "bolt":
      return sourcePrompt(
        ctx,
        `Add this Quarry UI component to the project and render it on the main page so I can see it.`,
        "If the project does not define shadcn color tokens, add the standard ones (background, foreground, card, muted, border, primary) to the Tailwind theme first."
      );
    default:
      return `Install the "${ctx.item.title}" component from Quarry UI.

${ctx.item.description}

Run: npx shadcn@latest add ${registryUrl(ctx.item.name)}

Then use it:

${usageBlock(ctx.item)}

${themeNote(ctx)}
If you cannot run commands, use this code instead after installing ${npmPackages(ctx)}:

\`\`\`tsx
${ctx.source.trim()}
\`\`\``;
  }
}


