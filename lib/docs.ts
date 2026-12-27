import { getItems, ownerOf } from "@/lib/registry";
import { CONTACT_EMAIL, NAMESPACE, NAMESPACE_SETUP, SITE_NAME, SITE_URL } from "@/lib/site";

/** The documentation, as data. The site pages and the PDF are both drawn from this one file. */
export type Block =
  | { t: "p"; text: string }
  | { t: "h3"; text: string }
  | { t: "code"; code: string; lang?: string; title?: string }
  | { t: "list"; items: string[]; ordered?: boolean }
  | { t: "table"; head: string[]; rows: string[][] }
  | { t: "note"; text: string; title?: string }
  | { t: "tabs"; label: string; tabs: { label: string; icon?: string; blocks: Block[] }[] };

export type Doc = { slug: string; group: string; title: string; lead: string; blocks: Block[] };

const R = `${SITE_URL}/r`;

function counts() {
  const items = getItems();
  const n = (o: string) => items.filter((i) => ownerOf(i) === o).length;
  return { components: n("components"), templates: n("templates"), backgrounds: n("backgrounds"), loaders: n("loaders") };
}

export function getDocs(): Doc[] {
  const c = counts();
  return [
    {
      slug: "introduction",
      group: "Getting started",
      title: "Introduction",
      lead: `${SITE_NAME} is a free, open source library of React components, full app templates, backgrounds and loaders. You copy what you need into your project and it becomes your code.`,
      blocks: [
        { t: "p", text: "There is no package to install and no version to keep up with. Each item is a small registry entry that the shadcn CLI turns into plain files in your repository. Read them, change them, delete the parts you do not need." },
        { t: "h3", text: "What is inside" },
        {
          t: "table",
          head: ["Collection", "Count", "What it is"],
          rows: [
            ["Components", String(c.components), "Heroes, type, menus, cards, scroll stories, forms, footers and 404 pages. Each one has an idea of its own."],
            ["Templates", String(c.templates), "Whole apps that install into your Next.js project: AI Chat, File Manager, Learning Platform and Abyss, plus twenty websites that play a 3D film as you scroll."],
            ["Backgrounds", String(c.backgrounds), "Live canvases with controls, for hero sections and full pages."],
            ["Loaders", String(c.loaders), "Small loading motions you can drop in anywhere."],
            ["Design systems", "78", "DESIGN.md briefs for well known brands, written for AI tools to read."],
          ],
        },
        { t: "h3", text: "How it works" },
        {
          t: "list",
          ordered: true,
          items: [
            "Find something on the site and open its page.",
            "Run the install command, or press Copy prompt and paste it into your AI tool.",
            "The CLI writes the source into your project and adds any packages it needs.",
            "Import it, pass your own content, and change anything you like.",
          ],
        },
        { t: "h3", text: "Principles" },
        {
          t: "list",
          items: [
            "**It fits in.** Interface pieces read your shadcn theme. Pieces with a look of their own take their colours as props.",
            "**One file each.** Open a component and you can read the whole thing.",
            "**It behaves like the real thing.** Things have weight. You can grab them, let go and change your mind halfway.",
            "**Everyone gets the words.** Text and links are real HTML, focus is visible, and motion holds still for people who ask.",
          ],
        },
      ],
    },
    {
      slug: "installation",
      group: "Getting started",
      title: "Installation",
      lead: "Quarry UI installs through the shadcn CLI. If your project already uses shadcn/ui, you can add a component right now.",
      blocks: [
        { t: "h3", text: "Requirements" },
        {
          t: "list",
          items: [
            "A React project. Templates need Next.js with the App Router.",
            "Tailwind CSS 4.",
            "shadcn/ui set up in the project, so a `components.json` file exists.",
            "Node.js 20 or newer.",
          ],
        },
        { t: "h3", text: "Set up shadcn once" },
        { t: "p", text: "Skip this if you already have a `components.json`." },
        { t: "code", lang: "bash", code: "npx shadcn@latest init" },
        { t: "h3", text: "Add a component" },
        { t: "p", text: "Every item has a JSON address on this site. Pass it to the CLI:" },
        { t: "code", lang: "bash", code: `npx shadcn@latest add ${R}/pull-cord.json` },
        { t: "p", text: "The CLI copies the file into your components folder, installs any packages it needs and makes sure `lib/utils.ts` has the `cn()` helper." },
        { t: "h3", text: "Other package managers" },
        {
          t: "table",
          head: ["Manager", "Command"],
          rows: [
            ["npm", `npx shadcn@latest add ${R}/<name>.json`],
            ["pnpm", `pnpm dlx shadcn@latest add ${R}/<name>.json`],
            ["yarn", `yarn dlx shadcn@latest add ${R}/<name>.json`],
            ["bun", `bunx --bun shadcn@latest add ${R}/<name>.json`],
          ],
        },
        { t: "h3", text: "Add a template" },
        { t: "p", text: "Templates are installed the same way. They write several files, including pages under `app/`:" },
        { t: "code", lang: "bash", code: `npx shadcn@latest add ${R}/ai-chat.json` },
        { t: "p", text: "Start your dev server and open the route the template documents, for example `/ai-chat`." },
        { t: "note", title: "Overwriting", text: "If a file already exists, the CLI asks before replacing it. Commit your work first so you can review the diff." },
      ],
    },
    {
      slug: "quick-start",
      group: "Getting started",
      title: "Quick start",
      lead: "From an empty page to a working component in about a minute.",
      blocks: [
        { t: "p", text: "This walks through Pull Cord, a lamp cord that turns the lights of your page on and off. Every other component follows the same steps." },
        { t: "h3", text: "1. Install it" },
        { t: "code", lang: "bash", code: `npx shadcn@latest add ${R}/pull-cord.json` },
        { t: "h3", text: "2. Use it" },
        {
          t: "code",
          lang: "tsx",
          title: "app/page.tsx",
          code: `import { PullCord } from "@/components/pull-cord";

export default function Page() {
  return (
    <PullCord>
      <main className="min-h-dvh">Tug the cord and the lights come on.</main>
    </PullCord>
  );
}`,
        },
        { t: "h3", text: "3. Make it yours" },
        { t: "p", text: "Every component has sensible defaults and accepts your own content through props. Each one also takes a `className`, merged with `cn()`, so you can adjust spacing and size without editing the file." },
        { t: "code", lang: "tsx", code: `<PullCord className="min-h-dvh">...</PullCord>` },
        { t: "p", text: "When props are not enough, open the file in `components/` and edit it. It is your code." },
        { t: "note", title: "Each page shows its own usage", text: "Open any item on the site to see a live preview, the install command, the props and a usage snippet." },
      ],
    },
    {
      slug: "mcp",
      group: "Getting started",
      title: "Use it from your AI tool",
      lead: "Set it up once, then ask for things by name. Your AI tool can search the library, read the code and install what you want.",
      blocks: [
        { t: "p", text: "This uses the official shadcn MCP server. MCP is how AI tools talk to other programs. There is no extra server from us to trust, no key and no account." },
        { t: "h3", text: "1. Tell your project about Quarry" },
        { t: "p", text: "Run this once in a project that already has shadcn/ui. It adds one line to your `components.json`." },
        { t: "code", lang: "bash", code: NAMESPACE_SETUP },
        { t: "h3", text: "2. Connect your tool" },
        {
          t: "tabs",
          label: "AI tool",
          tabs: [
            { label: "Claude Code", icon: "claude-code", blocks: [{ t: "code", lang: "bash", code: "npx shadcn@latest mcp init --client claude" }, { t: "p", text: "Restart Claude Code. Type `/mcp` and you should see **shadcn** connected." }] },
            { label: "Cursor", icon: "cursor", blocks: [{ t: "code", lang: "bash", code: "npx shadcn@latest mcp init --client cursor" }, { t: "p", text: "Open Cursor Settings, find MCP and switch on **shadcn**." }] },
            { label: "VS Code", blocks: [{ t: "code", lang: "bash", code: "npx shadcn@latest mcp init --client vscode" }, { t: "p", text: "Open `.vscode/mcp.json`, press **Start** next to shadcn, then use Copilot Chat in agent mode." }] },
            { label: "Codex", icon: "codex", blocks: [{ t: "p", text: "Add this to `~/.codex/config.toml`, then restart Codex." }, { t: "code", lang: "toml", title: "config.toml", code: '[mcp_servers.shadcn]\ncommand = "npx"\nargs = ["shadcn@latest", "mcp"]' }] },
            { label: "Anything else", blocks: [{ t: "p", text: "Most tools read a file like this one. Look for MCP in the settings." }, { t: "code", lang: "json", title: "mcp.json", code: '{\n  "mcpServers": {\n    "shadcn": {\n      "command": "npx",\n      "args": ["shadcn@latest", "mcp"]\n    }\n  }\n}' }] },
          ],
        },
        { t: "h3", text: "3. Ask" },
        { t: "code", lang: "text", code: `Add the lock code from ${NAMESPACE} to my login page and check the code with my verify function.` },
        { t: "code", lang: "text", code: `Find a footer with water in it from ${NAMESPACE} and use my own links.` },
        { t: "code", lang: "text", code: `What does ${NAMESPACE} have for picking dates? Show me how to use it.` },
        { t: "h3", text: "Without an AI tool" },
        { t: "p", text: "The short name works in the terminal too, after step 1." },
        { t: "code", lang: "bash", code: `npx shadcn@latest add ${NAMESPACE}/pull-cord\nnpx shadcn@latest search ${NAMESPACE} -q "footer"\nnpx shadcn@latest view ${NAMESPACE}/lock-code` },
        { t: "h3", text: "Open in v0" },
        { t: "p", text: "Every component, background and loader page has an **Open in v0** link. It opens the piece in v0, where you can change it by chatting before you install anything." },
        { t: "note", title: "It cannot find Quarry", text: "Check that `components.json` has a `registries` entry for `@quarry`, then restart your tool. MCP servers read that file when they start." },
      ],
    },
    {
      slug: "ai-prompts",
      group: "Getting started",
      title: "Copy prompt",
      lead: "Prefer to let an AI tool do the work? Every item has a Copy prompt button.",
      blocks: [
        { t: "p", text: "The prompt contains everything the tool needs: what to install, how to import it, and for some tools the full source. Paste it into the tool and it sets the component up in your project." },
        { t: "h3", text: "Supported tools" },
        {
          t: "table",
          head: ["Tool", "How it works"],
          rows: [
            ["Claude Code", "Runs the install command for you"],
            ["Codex", "Runs the install command for you"],
            ["Cursor", "Agent mode with a terminal"],
            ["v0", "Paste the source"],
            ["Lovable", "Paste the source"],
            ["bolt.new", "Paste the source"],
            ["Replit", "Agent with a shell"],
          ],
        },
        { t: "p", text: "Use the arrow next to the button to choose your tool. The site remembers your choice." },
        { t: "h3", text: "Limits" },
        { t: "p", text: "You can copy a couple of prompts without an account. After that, sign in with Google or GitHub to keep copying. Signing in is free and only stores your name, email and bookmarks. The install command and the source code are never limited." },
      ],
    },
    {
      slug: "theming",
      group: "Guides",
      title: "Theming",
      lead: "Components follow your design system because they only use shadcn tokens.",
      blocks: [
        { t: "p", text: "There are no hard coded colours in a Quarry component. Everything reads CSS variables from your `globals.css`, so a new theme or dark mode applies to every component at once." },
        { t: "h3", text: "Tokens in use" },
        {
          t: "table",
          head: ["Token", "Used for"],
          rows: [
            ["`background`, `foreground`", "Page surface and default text"],
            ["`card`, `card-foreground`", "Raised panels and cards"],
            ["`muted`, `muted-foreground`", "Quiet surfaces and secondary text"],
            ["`primary`, `primary-foreground`", "Main buttons and emphasis"],
            ["`accent`, `accent-foreground`", "Hover states and highlights"],
            ["`border`, `ring`", "Outlines and focus rings"],
            ["`destructive`", "Errors and delete actions"],
          ],
        },
        { t: "h3", text: "Change the look" },
        { t: "p", text: "Edit the variables in your stylesheet. Nothing inside the components needs to change." },
        {
          t: "code",
          lang: "css",
          title: "globals.css",
          code: `:root {
  --background: oklch(0.985 0 0);
  --foreground: oklch(0.16 0 0);
  --primary: oklch(0.18 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --border: oklch(0.91 0 0);
}

.dark {
  --background: oklch(0.12 0 0);
  --foreground: oklch(0.97 0 0);
  --primary: oklch(0.97 0 0);
  --primary-foreground: oklch(0.14 0 0);
}`,
        },
        { t: "h3", text: "Dark mode" },
        { t: "p", text: "Use the `dark` class on a parent element, the same way shadcn does. Components switch with it and need no extra props." },
        { t: "h3", text: "Presets on the site" },
        { t: "p", text: "Previews on the site wrap some components in a preset, a small set of tokens and a font they were designed with. The component page shows the preset as CSS you can paste into your own `globals.css` if you want the same look." },
      ],
    },
    {
      slug: "components",
      group: "Guides",
      title: "Components",
      lead: "How components are built, and how to change them.",
      blocks: [
        { t: "h3", text: "Anatomy" },
        { t: "p", text: "Each component is a single file with a named export and a `className` prop." },
        {
          t: "code",
          lang: "tsx",
          code: `import { cn } from "@/lib/utils";

export function Example({ title = "Hello", className }: { title?: string; className?: string }) {
  return <section className={cn("rounded-2xl border bg-card p-6", className)}>{title}</section>;
}`,
        },
        { t: "h3", text: "Kinds" },
        { t: "p", text: "The sidebar lists the kinds: heroes, type, navigation, cards, scroll stories and so on. Pick one and the page shows everything of that kind, moving. The bar above the cards filters by any word and changes the order." },
        { t: "h3", text: "Customising" },
        {
          t: "list",
          items: [
            "**Props first.** Pass your own text, items and images.",
            "**className second.** Adjust layout and spacing from outside.",
            "**Edit the source last.** The file is in your repository. Change what you like.",
          ],
        },
        { t: "h3", text: "Scroll driven sections" },
        { t: "p", text: "Pinned sections such as Scene Handover and Cloud Rise follow the page scroll by default. If you place one inside a scrolling box, make the box `position: relative`, pass it as `scrollContainer` and set `stageHeight` to the height of the box." },
        { t: "code", lang: "tsx", code: `const box = useRef<HTMLDivElement>(null);

<div ref={box} className="relative h-[34rem] overflow-y-auto">
  <CloudRise scrollContainer={box} stageHeight="34rem" />
</div>` },
        { t: "h3", text: "Motion" },
        { t: "p", text: "Motion is plain CSS, `framer-motion` or WebGL2, whichever suits the piece. Scenes stop drawing when they are off screen and hold still for `prefers-reduced-motion`." },
        { t: "h3", text: "Dependencies" },
        { t: "p", text: "The install command adds what a component needs. Many need none at all. The rest mostly use `framer-motion` and `lucide-react`." },
      ],
    },
    {
      slug: "templates",
      group: "Guides",
      title: "Templates",
      lead: "Complete apps that install into a Next.js project and become yours.",
      blocks: [
        { t: "p", text: "A template is a set of files: pages under `app/`, components, a small data layer and a layout. Everything runs on sample data, so you can see it working before you connect anything." },
        {
          t: "table",
          head: ["Template", "Install", "Routes"],
          rows: [
            ["AI Chat", `npx shadcn@latest add ${R}/ai-chat.json`, "/ai-chat, /ai-chat/c/[id], /ai-chat/projects/[slug]"],
            ["File Manager", `npx shadcn@latest add ${R}/file-manager.json`, "/file-manager and its folders"],
            ["Learning Platform", `npx shadcn@latest add ${R}/lms.json`, "/lms, /lms/content, /lms/reports"],
            ["Abyss", `npx shadcn@latest add ${R}/abyss.json`, "/abyss, /abyss/login, /abyss/signup"],
            ["Corvelle Night Train", `npx shadcn@latest add ${R}/corvelle.json`, "/corvelle"],
            ["Tizzone Pizzeria", `npx shadcn@latest add ${R}/tizzone.json`, "/tizzone"],
            ["Mintwell Dental", `npx shadcn@latest add ${R}/mintwell.json`, "/mintwell"],
            ["Ondée Salon", `npx shadcn@latest add ${R}/ondee.json`, "/ondee"],
            ["Aperta Eye Clinic", `npx shadcn@latest add ${R}/aperta.json`, "/aperta"],
            ["Field Day Flowers", `npx shadcn@latest add ${R}/field-day.json`, "/field-day"],
            ["Tickle Soda", `npx shadcn@latest add ${R}/tickle.json`, "/tickle"],
            ["Grunthaus Gym", `npx shadcn@latest add ${R}/grunthaus.json`, "/grunthaus"],
            ["Ines Varga Photography", `npx shadcn@latest add ${R}/ines-varga.json`, "/ines-varga"],
            ["Sundial House", `npx shadcn@latest add ${R}/sundial-house.json`, "/sundial-house"],
            ["Proofwell Coaching", `npx shadcn@latest add ${R}/proofwell.json`, "/proofwell"],
            ["The Long Dusk Hotel", `npx shadcn@latest add ${R}/the-long-dusk.json`, "/the-long-dusk"],
            ["Oyane Fashion", `npx shadcn@latest add ${R}/oyane.json`, "/oyane"],
            ["Foldaway Trips", `npx shadcn@latest add ${R}/foldaway.json`, "/foldaway"],
            ["Studio Hessian Interiors", `npx shadcn@latest add ${R}/studio-hessian.json`, "/studio-hessian"],
            ["Ninebore Machining", `npx shadcn@latest add ${R}/ninebore.json`, "/ninebore"],
            ["Flockdesk Support Inbox", `npx shadcn@latest add ${R}/flockdesk.json`, "/flockdesk"],
            ["Halfpast Events", `npx shadcn@latest add ${R}/halfpast.json`, "/halfpast"],
            ["Nila Raman Portfolio", `npx shadcn@latest add ${R}/nila-raman.json`, "/nila-raman"],
            ["Long Pour Café", `npx shadcn@latest add ${R}/long-pour.json`, "/long-pour"],
          ],
        },
        { t: "h3", text: "Mount point" },
        { t: "p", text: "Each template lives under its own folder in `app/`. Links inside it work wherever it is mounted, so you can move the folder or serve it from a different path." },
        { t: "h3", text: "Scroll websites" },
        { t: "p", text: "Every template except the four apps is a full website that opens with a 3D film: a café, a hotel, a gym, a student portfolio, a machine shop and more. Scrolling plays it, and scrolling back up plays it in reverse. They need the `three` and `gsap` packages, which the CLI installs for you." },
        {
          t: "list",
          items: [
            "**Words and prices.** Prices, services and lists are in `lib/<name>/data.ts`. Headlines are in `components/<name>/page.tsx`.",
            "**Film.** The camera path and timing are in `components/<name>/film.ts`, counted from 0 at the top to 1 at the end.",
            "**Pictures.** They load from the Quarry site at first. Before you ship, copy them into `public/films/<name>` and change the path in `lib/<name>/assets.ts`.",
            "**Forms.** Booking and order forms only show a message. Connect them to your own system.",
            "**Fallbacks.** Without WebGL the page shows a still picture instead of the film. With reduced motion turned on, nothing moves unless you scroll.",
          ],
        },
        { t: "h3", text: "Connect your backend" },
        {
          t: "list",
          items: [
            "**AI Chat and Abyss.** Replace the `replyFor` function in the data file with a call to your model API and stream tokens into the message.",
            "**Abyss sign in and sign up.** The forms validate input and then open the chat. Connect their submit handlers to your auth service.",
            "**File Manager and Learning Platform.** Swap the sample data in the template's `lib` folder for your own queries.",
          ],
        },
        { t: "note", title: "Theme", text: "App templates read your tokens, and the preview on the site sets its own theme so you see the design as intended. Scroll websites bring their own colours and fonts." },
      ],
    },
    {
      slug: "backgrounds",
      group: "Guides",
      title: "Backgrounds",
      lead: "Live canvases for hero sections and full pages, each with controls you can tune.",
      blocks: [
        { t: "p", text: "Backgrounds are components that fill their container. Give them a height, put your content inside as children, and they draw behind it." },
        {
          t: "code",
          lang: "tsx",
          code: `import { MoltenGlass } from "@/components/molten-glass";

export default function Hero() {
  return (
    <div className="h-screen">
      <MoltenGlass look="magenta">
        <h1>Your headline</h1>
      </MoltenGlass>
    </div>
  );
}`,
        },
        { t: "h3", text: "Controls" },
        { t: "p", text: "The preview on every background page has controls for its props: colour, speed, density, cursor behaviour. Set them until it looks right, then copy the values into your code." },
        { t: "h3", text: "Looks" },
        { t: "p", text: "The picture backgrounds, such as Firefly Valley, Molten Glass or Palm Shadow, come with four named looks. Pass look=\"magenta\", or give your own list in colors. The order of the colours is written in the comment at the top of each file." },
        { t: "h3", text: "Pictures" },
        { t: "p", text: "Some backgrounds and footers are built on a picture: Liquid Chrome, Alpine Chapel, Marble Coast, Firefly Valley and others. The pictures load from this site while you try them out. Before you ship, copy the files from public/backgrounds or public/footers in the repository into your own public folder, then pass the folder as from, or the picture as image for the postcard." },
        { t: "h3", text: "Performance" },
        {
          t: "list",
          items: [
            "Canvases pause when scrolled out of view.",
            "Reduced motion shows a still frame instead of animating.",
          ],
        },
      ],
    },
    {
      slug: "ascii-aquarium",
      group: "Guides",
      title: "ASCII Aquarium",
      lead: "Sea creatures, birds and pets drawn as live ASCII, with colourways and controls. Used by the Abyss template.",
      blocks: [
        { t: "p", text: "The aquarium paints each animal into a tiny hidden canvas, one pixel per character cell, then turns every pixel into a glyph by how dark it is. Large animals such as sharks and whales are drawn as soft shapes and look like shaded ASCII art. Small ones such as birds, fish, butterflies and pets are pixel sprites on muted tiles." },
        { t: "code", lang: "bash", code: `npx shadcn@latest add ${R}/ascii-aquarium.json` },
        {
          t: "code",
          lang: "tsx",
          code: `import { AsciiAquarium } from "@/components/ascii-aquarium";

export default function Hero() {
  return (
    <div className="h-screen">
      <AsciiAquarium animal="jellyfish" colorway="dusk">
        <h1>Something is swimming</h1>
      </AsciiAquarium>
    </div>
  );
}`,
        },
        { t: "h3", text: "Animals" },
        {
          t: "table",
          head: ["Group", "Values"],
          rows: [
            ["Ocean", "`shark`, `hammerhead`, `manta`, `whale`, `turtle`, `jellyfish`, `school`"],
            ["Sky", "`birds`, `butterflies`"],
            ["Land", "`dog`, `cat`, `rabbit`, `pets`"],
          ],
        },
        { t: "p", text: "Land animals sit in a small meadow with trees and grass. They blink, wag, and hop to a new spot every few seconds. `pets` shows a dog, a cat and a rabbit together." },
        { t: "h3", text: "Colourways" },
        { t: "p", text: "`theme` reads your own `background`, `foreground` and `primary` tokens and follows light and dark mode. The others are fixed: `abyss`, `mono`, `ember`, `kelp`, `dusk` and `paper`. The `COLORWAYS` export lists their colours." },
        { t: "h3", text: "Props" },
        {
          t: "table",
          head: ["Prop", "Default", "What it does"],
          rows: [
            ["`animal`", "`shark`", "Which animal or scene to draw."],
            ["`colorway`", "`theme`", "Colours. `theme` uses your tokens."],
            ["`count`", "auto", "How many animals. Chosen from the stage size when empty."],
            ["`speed`", "`1`", "Pace of everything. Can be changed live."],
            ["`scale`", "`1`", "Size of the animals. Can be changed live."],
            ["`detail`", "`9`", "Size of one character cell in px. Smaller is finer."],
            ["`look`", "`auto`", "`tiles`, `glyphs` or `auto`, which picks what suits the animal."],
            ["`grid`", "`true`", "Faint cell grid behind everything. Tiles only."],
            ["`bubbles`", "`true`", "Rising flecks in water scenes."],
            ["`pointer`", "`avoid`", "`avoid`, `attract` or `off`. How animals react to the cursor."],
            ["`paused`", "`false`", "Stops the motion and keeps the frame."],
            ["`calm`", "`0.6`", "Fades the scene behind your content, 0 to 1."],
            ["`dim`", "`0`", "Fades the whole scene, 0 to 1."],
            ["`avoid`", "children", "A ref to an element animals should keep clear of."],
            ["`className`", "none", "Set a height here. The component fills its container."],
          ],
        },
        { t: "h3", text: "Tips" },
        {
          t: "list",
          items: [
            "Always give the container a height. The scene fills it.",
            "Use `avoid` with a ref to your prompt box or card so animals swim around it.",
            "Raise `dim` behind long text, and lower `speed` for calmer screens.",
            "Reduced motion draws a single still frame and stops the loop.",
          ],
        },
      ],
    },
    {
      slug: "ascii-lagoon",
      group: "Guides",
      title: "ASCII Lagoon",
      lead: "A top down Hawaiian lagoon drawn as ASCII cells, on a seamless loop.",
      blocks: [
        { t: "p", text: "Turtles, a manta, dolphins, a school of yellow tangs and a humpback swim over a reef while hibiscus and plumeria drift past. Sun bands and caustics move across the water. The whole scene is a pure function of time, and every motion has a whole number of cycles per loop, so the 24.5 second loop repeats without a seam." },
        { t: "code", lang: "bash", code: `npx shadcn@latest add ${R}/ascii-lagoon.json` },
        {
          t: "code",
          lang: "tsx",
          code: `import { AsciiLagoon } from "@/components/ascii-lagoon";

export default function Hero() {
  return (
    <div className="h-screen">
      <AsciiLagoon>
        <h1>What is on your mind?</h1>
      </AsciiLagoon>
    </div>
  );
}`,
        },
        { t: "h3", text: "Props" },
        {
          t: "table",
          head: ["Prop", "Default", "What it does"],
          rows: [
            ["`speed`", "`1`", "Playback speed. Can be changed live without a jump."],
            ["`glyphs`", "`true`", "Draw a character on every cell. Off leaves plain coloured cells."],
            ["`frost`", "`true`", "Blur and brighten the water behind the children."],
            ["`paused`", "`false`", "Hold the current frame."],
            ["`className`", "none", "Set a height here. The scene covers its container."],
          ],
        },
        { t: "h3", text: "Notes" },
        {
          t: "list",
          items: [
            "The scene is drawn on a fixed 1944 by 1760 stage and scaled to cover its container, so it fits any shape.",
            "The palette is fixed. It is a scene, not a theme. Put dark text on it, as the frosted centre is bright.",
            "It uses your Geist Mono font when the page has it and falls back to a system monospace.",
            "It pauses when scrolled out of view. Reduced motion shows one still frame.",
            "To record a video, screen record the tab. One loop is 24.5 seconds.",
          ],
        },
      ],
    },
    {
      slug: "loaders",
      group: "Guides",
      title: "Loaders",
      lead: "Small loading motions that match any theme.",
      blocks: [
        { t: "p", text: "Loaders are tiny components with no required props. Drop one where something is loading." },
        { t: "code", lang: "tsx", code: `import { ArcSpinner } from "@/components/arc-spinner";\n\n<ArcSpinner className="size-8" />` },
        { t: "p", text: "They use `currentColor`, so they take the text colour of their parent. Put them in a button, a card or a full page overlay." },
      ],
    },
    {
      slug: "design-systems",
      group: "Guides",
      title: "Design systems",
      lead: "DESIGN.md briefs your AI tool can read to build in a familiar visual language.",
      blocks: [
        { t: "p", text: "A DESIGN.md is a plain text description of a design language: colours, type, spacing, components and the reasoning behind them. The site has briefs for 78 well known brands." },
        { t: "h3", text: "How to use one" },
        {
          t: "list",
          ordered: true,
          items: [
            "Open a brand on the Design systems page and download or copy its DESIGN.md.",
            "Save it in your project root as `DESIGN.md`.",
            "Ask your AI tool to build a page following it.",
          ],
        },
        { t: "code", lang: "text", code: "Build a pricing page that follows DESIGN.md. Use its colours, type scale and component rules." },
        { t: "note", title: "Brand names", text: "The briefs describe the public look of each brand for reference. Names and designs belong to their owners, and a brief gives you no right to use their trademarks. Build your own product in your own name." },
      ],
    },
    {
      slug: "skills",
      group: "Guides",
      title: "Agent skill",
      lead: "Teach your AI agent to build 3D scroll websites the way we do.",
      blocks: [
        { t: "p", text: "A skill is a folder of instructions, examples and scripts that an AI agent reads when a task needs it. This one covers the whole job: the idea, the pictures, the WebGL film, fonts, the page below it, and checking the result." },
        { t: "h3", text: "Install" },
        { t: "code", lang: "bash", code: "npx skills add PRODHOSH/quarry-ui --skill 3d-scroll-websites" },
        { t: "p", text: "The installer asks which agent to add it to, such as Claude Code, Cursor or Codex." },
        { t: "h3", text: "Use it" },
        { t: "code", lang: "text", code: "Build a 3D scroll website for a small bakery. The camera should walk in from the street and end at the counter." },
        {
          t: "list",
          items: [
            "It first asks what the site is for, how it should feel and which image tool you have.",
            "Pictures can come from ChatGPT, Gemini, another tool or your own photos. A site can also be built without any.",
            "The included film engine is for Next.js with Tailwind. In other projects the agent uses the same ideas with what you already have.",
          ],
        },
        { t: "note", title: "A guide, not a rulebook", text: "Your brief, brand and existing code come first. The fonts, tools and techniques in the skill are suggestions." },
      ],
    },
    {
      slug: "registry",
      group: "Reference",
      title: "Registry",
      lead: "How items are published, and how tools and agents can read them.",
      blocks: [
        { t: "p", text: "Quarry UI is a shadcn registry. Every item is a JSON file at a predictable address." },
        { t: "code", lang: "text", code: `${R}/<name>.json` },
        { t: "h3", text: "Machine readable indexes" },
        {
          t: "table",
          head: ["Address", "Contents"],
          rows: [
            ["`/llms.txt`", "A short index of every component, template, background and loader."],
            ["`/llms-full.txt`", "The index with descriptions and usage for each item."],
            ["`/sitemap.xml`", "Every public page."],
            ["`/r/<name>.json`", "The install payload for one item."],
          ],
        },
        { t: "h3", text: "Item shape" },
        {
          t: "code",
          lang: "json",
          code: `{
  "name": "cloud-rise",
  "type": "registry:component",
  "title": "Cloud Rise",
  "dependencies": ["framer-motion"],
  "registryDependencies": ["utils"],
  "files": [{ "path": "registry/quarry/cloud-rise.tsx", "type": "registry:component" }]
}`,
        },
        { t: "p", text: "Multi file items, such as templates, list every file with a `target` path that says where it is written in your project." },
      ],
    },
    {
      slug: "self-hosting",
      group: "Reference",
      title: "Run it yourself",
      lead: "Clone the site, run it locally, or deploy your own copy.",
      blocks: [
        { t: "h3", text: "Run locally" },
        {
          t: "code",
          lang: "bash",
          code: `git clone https://github.com/PRODHOSH/quarry-ui.git
cd quarry-ui
npm install
npm run dev`,
        },
        { t: "p", text: "Open http://localhost:3000. The site works without any configuration. Sign in, saved items and Copy prompt need one more command, explained below." },
        { t: "h3", text: "Scripts" },
        {
          t: "table",
          head: ["Command", "What it does"],
          rows: [
            ["`npm run dev`", "Start the dev server."],
            ["`npm run build`", "Build the registry JSON, then the site, into `out`."],
            ["`npm start`", "Serve the built site the way Cloudflare does."],
            ["`npm run registry:build`", "Build only the registry JSON into `public/r`."],
            ["`npm run demos`", "List the previews in `registry/demos` for the site."],
            ["`npm run media`", "Fingerprint the stills and films on the cards, so browsers can keep them."],
            ["`npm run lint`", "Run ESLint."],
            ["`npm run typecheck`", "Write the route types, then run the TypeScript compiler without emitting."],
          ],
        },
        { t: "h3", text: "Environment variables" },
        { t: "p", text: "All optional. Copy `.env.example` to `.env.local` and fill what you need. They are read while the site is built." },
        {
          t: "table",
          head: ["Variable", "Purpose"],
          rows: [
            ["`NEXT_PUBLIC_SITE_URL`", "The public address of your copy. Used in links, the sitemap and install commands."],
            ["`NEXT_PUBLIC_CONTACT_EMAIL`", "Where the contact links point."],
            ["`NEXT_PUBLIC_GITHUB_URL`", "Your repository address."],
            ["`NEXT_PUBLIC_GA_ID`", "Google Analytics measurement id. Leave empty to turn it off."],
            ["`NEXT_PUBLIC_CLARITY_ID`", "Microsoft Clarity project id. Leave empty to turn it off."],
          ],
        },
        { t: "h3", text: "Sign in and saved items" },
        { t: "p", text: "Accounts, saved items, the waiting list and the prompt counter live in one small Cloudflare Worker with a D1 database. To run it on your computer:" },
        {
          t: "code",
          lang: "bash",
          code: `cp .dev.vars.example .dev.vars
npm run build
npx wrangler d1 migrations apply DB --local
npm run dev:api`,
        },
        { t: "p", text: "Keep it running next to `npm run dev`, which passes everything under `/api` on to it. Sign in needs your own Google and GitHub keys in `.dev.vars`. Their callback addresses end in `/api/auth/callback/google` and `/api/auth/callback/github`." },
        { t: "h3", text: "Deploy" },
        {
          t: "list",
          ordered: true,
          items: [
            "Create a database with `npx wrangler d1 create quarry-ui` and put its id in `wrangler.jsonc`. Change the domain there too.",
            "Add the secrets one by one with `npx wrangler secret put`: `PROMPT_SECRET` (a long random string), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.",
            "Run `npm run deploy`. It builds the site, updates the database and puts both online.",
          ],
        },
        { t: "p", text: "The pages are plain files in `out`, so any static host can serve them. Only the sign in, saved items and Copy prompt need the Worker." },
      ],
    },
    {
      slug: "contributing",
      group: "Reference",
      title: "Contributing",
      lead: "One good pull request makes a real difference. Here is the short version.",
      blocks: [
        { t: "h3", text: "Add a component" },
        {
          t: "list",
          ordered: true,
          items: [
            "Create `registry/quarry/<name>.tsx` with a named export and a `className` prop.",
            "Add an entry to `registry.json`. Copy a neighbour and change the details.",
            "Say what kind it is in `lib/kinds.ts`.",
            "Add a preview at `registry/demos/<name>.tsx` and run `npm run demos`.",
            "Save a picture at `public/thumbs/<name>.webp` and run `npm run media`.",
            "Run `npm run registry:build`.",
            "Open the page, then check light and dark mode, phone width and the keyboard.",
            "Run `npm run check`. It names anything you forgot and tells you how to fix it.",
            "Run `npm run typecheck` and `npm run lint`, then open the pull request.",
          ],
        },
        { t: "h3", text: "What a good component looks like" },
        {
          t: "list",
          items: [
            "An idea, not an effect. Would someone send it to a friend?",
            "One self contained file. It imports `@/lib/utils` and as few packages as it can.",
            "A named export and a `className` prop merged with `cn()`.",
            "Looks good with zero props, and the content is overridable.",
            "Colours are theme tokens or props with good defaults.",
            "It rests when it is off screen and holds still for reduced motion.",
            "Accessible: real buttons, visible focus, labels on icon buttons.",
            "Works at phone width.",
          ],
        },
        { t: "h3", text: "What happens next" },
        { t: "p", text: "A small bot takes a first look and says if something is missing. GitHub then builds the site and opens every page. After that a person reviews it, usually within a few days." },
        { t: "p", text: "The full guide is in CONTRIBUTING.md in the repository. Security problems should be reported privately, as described in SECURITY.md." },
      ],
    },
    {
      slug: "faq",
      group: "Reference",
      title: "Troubleshooting and FAQ",
      lead: "Quick answers to the things people ask most.",
      blocks: [
        { t: "h3", text: "The install command says components.json is missing" },
        { t: "p", text: "shadcn is not set up in the project yet. Run `npx shadcn@latest init`, then try again." },
        { t: "h3", text: "A component looks unstyled" },
        { t: "p", text: "Check that Tailwind CSS 4 is installed and that your stylesheet defines the shadcn tokens. Components read `--background`, `--foreground`, `--primary` and the rest, so a missing token shows as missing colour." },
        { t: "h3", text: "I get an error about the utils file" },
        { t: "p", text: "Components import `cn` from `@/lib/utils`. The CLI creates it for you. If you moved it, update the import or restore the file." },
        { t: "h3", text: "My background shows nothing" },
        { t: "p", text: "The container needs a height. Add `h-screen` or a fixed height to the parent, or pass a height class through `className`." },
        { t: "h3", text: "Can I use it in a commercial project?" },
        { t: "p", text: "Yes. The code is MIT licensed. No credit is needed." },
        { t: "h3", text: "Do I need an account?" },
        { t: "p", text: "No. Browsing, installing and copying source are open. An account is only needed for bookmarks and for copying more than a couple of prompts." },
        { t: "h3", text: "Does it work with Vite or Remix?" },
        { t: "p", text: "Components do, as long as you have Tailwind CSS 4 and shadcn set up. Templates are built for the Next.js App Router." },
        { t: "h3", text: "How do I get updates?" },
        { t: "p", text: "Run the install command again for the item and review the diff. Because the code is yours, the CLI asks before replacing files you have changed." },
        { t: "h3", text: "I found a bug or want a component" },
        { t: "p", text: `Open an issue on GitHub, or write to ${CONTACT_EMAIL}.` },
      ],
    },
    {
      slug: "license",
      group: "Reference",
      title: "License and credits",
      lead: "Free to use anywhere.",
      blocks: [
        { t: "p", text: "Quarry UI is released under the MIT License. You can use, copy, change and distribute it, in private and commercial work, without asking and without credit. The software comes with no warranty." },
        { t: "p", text: "A few assets come from other people and keep their own terms, including illustrations and the DESIGN.md collection. They are credited in THIRD_PARTY_NOTICES.md in the repository." },
        { t: "p", text: "Brand names and designs mentioned in the design briefs belong to their owners." },
      ],
    },
  ];
}

export function getDoc(slug: string) {
  return getDocs().find((d) => d.slug === slug);
}

export const DOC_GROUPS = ["Getting started", "Guides", "Reference"] as const;
