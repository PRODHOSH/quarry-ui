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
  | { t: "cards"; items: { title: string; text: string; href: string; icon: string }[] }
  | { t: "steps"; items: { title: string; blocks: Block[] }[] }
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
      group: "First steps",
      title: "Start here",
      lead: `${SITE_NAME} is a free collection of ready made pieces for React websites. You pick one, copy it into your project, and it is yours to change.`,
      blocks: [
        { t: "h3", text: "What do you want to do?" },
        {
          t: "cards",
          items: [
            { title: "Add a piece to my website", text: "You have a React project and want a menu, a footer or a hero in it. One command.", href: "/docs/installation", icon: "add" },
            { title: "Let my AI tool do it", text: "You build with Claude, Cursor, ChatGPT, v0 or Lovable. Copy a prompt, or connect it once.", href: "/docs/mcp", icon: "ai" },
            { title: "Start with a whole website", text: "You have nothing yet. Pick a finished site and change the words and pictures.", href: "/docs/templates", icon: "site" },
          ],
        },
        { t: "h3", text: "How it works" },
        {
          t: "steps",
          items: [
            { title: "Find something you like", blocks: [{ t: "p", text: "Open [Components](/components), or press ⌘K and type what you need, such as \"footer\" or \"restaurant\"." }] },
            { title: "Copy it into your project", blocks: [{ t: "p", text: "Every page has one command under the preview. It puts the code in your project as a normal file. If you use an AI tool, press **Copy prompt** there instead." }] },
            { title: "Make it yours", blocks: [{ t: "p", text: "Put in your own words and pictures. Nothing links back to us, so it keeps working whatever we do." }] },
          ],
        },
        { t: "h3", text: "What you can pick from" },
        {
          t: "table",
          head: ["Section", "How many", "What it is"],
          rows: [
            ["[Components](/components)", String(c.components), "Parts of a page: heroes, menus, cards, forms, footers and 404 pages."],
            ["[Templates](/templates)", String(c.templates), "Whole websites and apps. Twenty of them play a 3D film as you scroll."],
            ["[Backgrounds](/backgrounds)", String(c.backgrounds), "Moving scenes to put behind a hero or a whole page."],
            ["[Loaders](/loaders)", String(c.loaders), "Small animations for while something loads."],
            ["[Brand styles](/design)", "78", "How brands such as Stripe and Spotify use colour and type, as a file your AI tool can follow."],
          ],
        },
        { t: "h3", text: "Good to know" },
        {
          t: "list",
          items: [
            "**It is free.** You can use it in client work, and you do not have to credit us.",
            "**You need React and Tailwind CSS.** Templates also need Next.js.",
            "**You do not need an account.**",
            "**Stuck?** [Common problems](/docs/faq) has the usual fixes.",
          ],
        },
      ],
    },
    {
      slug: "installation",
      group: "First steps",
      title: "Install",
      lead: "From nothing to a working component in four steps. If your project already uses shadcn/ui, start at step 3.",
      blocks: [
        {
          t: "steps",
          items: [
            { title: "Open or create a project", blocks: [{ t: "p", text: "No project yet? This makes a new Next.js one with everything you need. Say yes to the suggested answers." }, { t: "code", lang: "bash", code: "npx create-next-app@latest my-site\ncd my-site" }, { t: "p", text: "You need Node.js 20 or newer. An existing React project works too, as long as it has Tailwind CSS 4." }] },
            { title: "Set up shadcn, once", blocks: [{ t: "p", text: "shadcn is the free tool that copies the code into your project. This adds a small settings file called `components.json`. If you already have that file, skip this step." }, { t: "code", lang: "bash", code: "npx shadcn@latest init" }] },
            { title: "Add a component", blocks: [{ t: "p", text: "Every page on this site has its own command at the top. This one adds Pull Cord, a lamp cord that turns the lights of your page on and off." }, { t: "code", lang: "bash", code: `npx shadcn@latest add ${R}/pull-cord.json` }, { t: "p", text: "You now have a new file, `components/pull-cord.tsx`." }] },
            {
              title: "Put it on a page",
              blocks: [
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
                { t: "p", text: "Run `npm run dev` and open http://localhost:3000. You should see the cord hanging from the top of the page. Pull it." },
              ],
            },
          ],
        },
        { t: "note", title: "What next", text: "The **Code** tab of every component shows an example you can paste. [Make it yours](/docs/theming) explains how to change colours, words and size." },
        { t: "h3", text: "Shorter commands" },
        { t: "p", text: "Run this once and you can use the short name instead of the full address." },
        { t: "code", lang: "bash", code: `${NAMESPACE_SETUP}\nnpx shadcn@latest add ${NAMESPACE}/pull-cord` },
        { t: "h3", text: "pnpm, yarn and bun" },
        { t: "p", text: "The small menu next to each command switches it for you. By hand, only the beginning changes." },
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
        { t: "note", title: "Files you already have", text: "If a file already exists, the command asks before it replaces it." },
      ],
    },
    {
      slug: "mcp",
      group: "First steps",
      title: "Use with AI",
      lead: "Your AI tool can add things from Quarry for you. There are two ways, and the first one needs no setup.",
      blocks: [
        {
          t: "cards",
          items: [
            { title: "Copy a prompt", text: "The quick way. Works in any AI tool, right now.", href: "#copy-a-prompt", icon: "copy" },
            { title: "Connect it once", text: "Then ask for things by name, and it finds and installs them.", href: "#connect-it-once", icon: "connect" },
          ],
        },
        { t: "h3", text: "Copy a prompt" },
        {
          t: "steps",
          items: [
            { title: "Open anything on this site", blocks: [{ t: "p", text: "For example [Pull Cord](/components/pull-cord)." }] },
            { title: "Press Copy prompt", blocks: [{ t: "p", text: "The prompt says what to install and how to use it. The arrow beside it has versions made for one tool." }] },
            { title: "Paste it into your AI tool", blocks: [{ t: "p", text: "Say where you want it, for example \"put this at the top of my home page\"." }] },
          ],
        },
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
        { t: "p", text: "You can copy two prompts without an account. After that, sign in with Google or GitHub to keep copying. It is free. The install command and the code are never limited." },
        { t: "h3", text: "Connect it once" },
        { t: "p", text: "This needs a project that already has shadcn. If yours does not, do the first two steps of [Install](/docs/installation)." },
        {
          t: "steps",
          items: [
            { title: "Tell your project about Quarry", blocks: [{ t: "p", text: "It adds one line to your `components.json`." }, { t: "code", lang: "bash", code: NAMESPACE_SETUP }] },
            { title: "Connect your tool", blocks: [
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
            ] },
            { title: "Ask for something", blocks: [{ t: "code", lang: "text", code: `Add the lock code from ${NAMESPACE} to my login page.` }, { t: "code", lang: "text", code: `Find a footer with water in it from ${NAMESPACE} and use my own links.` }, { t: "code", lang: "text", code: `What does ${NAMESPACE} have for picking dates?` }] },
          ],
        },
        { t: "note", title: "It cannot find Quarry", text: "Check that `components.json` has a `registries` entry for `@quarry`, then restart your AI tool." },
        { t: "h3", text: "What is MCP?" },
        { t: "p", text: "MCP is the standard way for AI tools to talk to other programs. This uses the official one from shadcn, so there is no server from us, no key and no account." },
        { t: "h3", text: "Teach it to build 3D websites" },
        { t: "p", text: "We also wrote down how we make our 3D scroll websites, as a skill your AI agent can read. It covers the idea, the pictures, the film, fonts and checking the result." },
        { t: "code", lang: "bash", code: "npx skills add PRODHOSH/quarry-ui --skill 3d-scroll-websites" },
        { t: "p", text: "The installer asks which agent to add it to, such as Claude Code, Cursor or Codex. Then ask for a website:" },
        { t: "code", lang: "text", code: "Build a 3D scroll website for a small bakery. The camera should walk in from the street and end at the counter." },
        { t: "p", text: "It first asks what the site is for, how it should feel and which image tool you have. Pictures can come from an AI tool or be your own photos." },
      ],
    },
    {
      slug: "theming",
      group: "Guides",
      title: "Make it yours",
      lead: "Change the words, the colours and the size, from the easiest way to the deepest.",
      blocks: [
        { t: "h3", text: "Words, pictures and size" },
        {
          t: "list",
          ordered: true,
          items: [
            "**Pass your own content.** The Props list on each page says what you can set, such as the title, the items or the pictures.",
            "**Add a `className`** for size and spacing, for example `<PullCord className=\"min-h-dvh\">`.",
            "**Open the file and edit it.** It is in your `components` folder, and it is your code.",
          ],
        },
        { t: "h3", text: "Colours" },
        { t: "p", text: "Most components take their colours from your shadcn theme, so they match your site on their own. Change a colour in `globals.css` and all of them follow. Pieces with a look of their own, such as painted scenes, take colours as props." },
        { t: "p", text: "These are the variables to edit." },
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
        { t: "h3", text: "Which colour is used where" },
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
        { t: "h3", text: "Dark mode" },
        { t: "p", text: "Use the `dark` class on a parent element, the same way shadcn does. Components switch with it and need no extra props." },
        { t: "h3", text: "Colours in our previews" },
        { t: "p", text: "Some previews on this site use their own colours and font. If you want the same look, open the **Code** tab of that component. The colours are at the bottom, ready to paste into `globals.css`." },
        { t: "h3", text: "Loaders" },
        { t: "p", text: "Loaders take the text colour around them. Put one in a button or a card and it fits." },
        { t: "code", lang: "tsx", code: `import { ArcSpinner } from "@/components/arc-spinner";\n\n<ArcSpinner className="size-8" />` },
        { t: "h3", text: "Scroll sections inside a box" },
        { t: "p", text: "Pinned sections such as Scene Handover and Cloud Rise follow the page scroll by default. If you place one inside a scrolling box, make the box `position: relative`, pass it as `scrollContainer` and set `stageHeight` to the height of the box." },
        { t: "code", lang: "tsx", code: `const box = useRef<HTMLDivElement>(null);

<div ref={box} className="relative h-[34rem] overflow-y-auto">
  <CloudRise scrollContainer={box} stageHeight="34rem" />
</div>` },
        { t: "h3", text: "Motion" },
        { t: "p", text: "Everything holds still for people who turned on reduced motion, and scenes stop drawing when they are off screen. You do not have to do anything for that." },
      ],
    },
    {
      slug: "templates",
      group: "Guides",
      title: "Templates",
      lead: "Whole websites and apps. Install one, change the words and pictures, and put it online.",
      blocks: [
        {
          t: "steps",
          items: [
            { title: "Pick one and try it", blocks: [{ t: "p", text: "Open a [template](/templates) and press **Try it here**. It is the real site, running." }] },
            { title: "Install it in a Next.js project", blocks: [{ t: "p", text: "No project yet? Do the first two steps of [Install](/docs/installation), then run the command from the template's page. This one is a café." }, { t: "code", lang: "bash", code: `npx shadcn@latest add ${R}/long-pour.json` }] },
            { title: "Open it", blocks: [{ t: "p", text: "Run `npm run dev` and open http://localhost:3000/long-pour. Every template lives at its own name, so it never replaces your pages." }] },
            { title: "Change the words and pictures", blocks: [{ t: "p", text: "Everything runs on sample content. The list below says which file holds what." }] },
          ],
        },
        { t: "h3", text: "Move it to your home page" },
        { t: "p", text: "Each template is one folder in `app`. Move its files up to `app` itself and it becomes your home page. The links inside it keep working." },
        { t: "h3", text: "Where things are in a scroll website" },
        { t: "p", text: "Twenty templates open with a 3D film that plays as you scroll. The packages they need are installed for you." },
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
        { t: "h3", text: "Connect your own data" },
        {
          t: "list",
          items: [
            "**AI Chat and Abyss.** Replace the `replyFor` function in the data file with a call to your model API and stream tokens into the message.",
            "**Abyss sign in and sign up.** The forms validate input and then open the chat. Connect their submit handlers to your auth service.",
            "**File Manager and Learning Platform.** Swap the sample data in the template's `lib` folder for your own queries.",
          ],
        },
        { t: "note", title: "Theme", text: "App templates read your tokens, and the preview on the site sets its own theme so you see the design as intended. Scroll websites bring their own colours and fonts." },
        { t: "h3", text: "Every template and its address" },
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
      ],
    },
    {
      slug: "backgrounds",
      group: "Guides",
      title: "Backgrounds",
      lead: "Moving scenes for a hero or a whole page, and how to set them up.",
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
        { t: "h3", text: "The two with guides of their own" },
        { t: "p", text: "[ASCII Aquarium](/docs/ascii-aquarium) and [ASCII Lagoon](/docs/ascii-lagoon) have more to set than the others." },
      ],
    },
    {
      slug: "design-systems",
      group: "Guides",
      title: "Brand styles",
      lead: "A file that tells your AI tool how a brand uses colour, type and space, so what it builds looks considered.",
      blocks: [
        { t: "p", text: "AI tools often make pages that all look alike. Give yours a `DESIGN.md` and it has rules to follow. There are 78 to pick from, such as Stripe, Spotify and Linear." },
        { t: "h3", text: "How to use one" },
        {
          t: "list",
          ordered: true,
          items: [
            "Open a brand on the [Brand styles](/design) page and press **Copy DESIGN.md**.",
            "Save it as `DESIGN.md` in the main folder of your project.",
            "Ask your AI tool to build a page following it.",
          ],
        },
        { t: "code", lang: "text", code: "Build a pricing page that follows DESIGN.md. Use its colours, type scale and component rules." },
        { t: "note", title: "Brand names", text: "The briefs describe the public look of each brand for reference. Names and designs belong to their owners, and a brief gives you no right to use their trademarks. Build your own product in your own name." },
      ],
    },
    {
      slug: "faq",
      group: "Help",
      title: "Common problems",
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
        { t: "p", text: "No. Browsing, installing and copying source are open. You can save things too, and they stay in your browser. An account keeps them on every device and lets you copy more than two prompts." },
        { t: "h3", text: "Does it work with Vite or Remix?" },
        { t: "p", text: "Components do, as long as you have Tailwind CSS 4 and shadcn set up. Templates are built for the Next.js App Router." },
        { t: "h3", text: "How do I get updates?" },
        { t: "p", text: "Run the install command again for the item and review the diff. Because the code is yours, the CLI asks before replacing files you have changed." },
        { t: "h3", text: "I found a bug or want a component" },
        { t: "p", text: `Open an issue on GitHub, or write to ${CONTACT_EMAIL}.` },
      ],
    },
    {
      slug: "registry",
      group: "Help",
      title: "Addresses for tools",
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
      group: "Help",
      title: "Run this site yourself",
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
        { t: "p", text: "Open http://localhost:3000. The site works without any configuration. Sign in, saved items and AI prompts need one more command, explained below." },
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
        { t: "p", text: "The pages are plain files in `out`, so any static host can serve them. Only the sign in, saved items and AI prompts need the Worker." },
      ],
    },
    {
      slug: "contributing",
      group: "Help",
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
      slug: "license",
      group: "Help",
      title: "License and credits",
      lead: "Free to use anywhere.",
      blocks: [
        { t: "p", text: "Quarry UI is released under the MIT License. You can use, copy, change and distribute it, in private and commercial work, without asking and without credit. The software comes with no warranty." },
        { t: "p", text: "A few assets come from other people and keep their own terms, including illustrations and the DESIGN.md collection. They are credited in THIRD_PARTY_NOTICES.md in the repository." },
        { t: "p", text: "Brand names and designs mentioned in the design briefs belong to their owners." },
      ],
    },
    {
      slug: "ascii-aquarium",
      group: "Backgrounds",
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
      group: "Backgrounds",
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
  ];
}

export function getDoc(slug: string) {
  return getDocs().find((d) => d.slug === slug);
}

/** The groups in the sidebar. A page in any other group is only linked from where it is useful. */
export const DOC_GROUPS = ["First steps", "Guides", "Help"] as const;
