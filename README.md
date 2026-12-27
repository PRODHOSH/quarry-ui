<p align="center">
  <a href="https://quarry-ui.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-light.png">
      <img alt="Quarry UI" src=".github/assets/logo-dark.png" width="300">
    </picture>
  </a>
</p>

<h3 align="center">Websites you can touch</h3>

<p align="center">
  React components that act like real things. You pull them, peel them, unzip them and shred them.<br>
  One command puts the code in your project, and it is yours.
</p>

<p align="center">
  <a href="https://quarry-ui.vercel.app"><b>See them all</b></a> ·
  <a href="https://quarry-ui.vercel.app/docs/installation">Docs</a> ·
  <a href="https://quarry-ui.vercel.app/docs/mcp">Use it from your AI tool</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="https://quarry-ui.vercel.app/components"><img alt="A hotel lights its lamps, a leaf forms on a coffee, photographs dry on a line, a jacket is unzipped, a map unfolds and a lighthouse turns" src=".github/assets/reel.webp" width="100%"></a>
</p>

<p align="center">
  <a href="https://github.com/PRODHOSH/quarry-ui/actions/workflows/ci.yml"><img alt="Checks" src="https://img.shields.io/github/actions/workflow/status/PRODHOSH/quarry-ui/ci.yml?branch=main&style=flat-square&label=checks&labelColor=111111"></a>
  <a href="https://github.com/PRODHOSH/quarry-ui/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/PRODHOSH/quarry-ui?style=flat-square&color=111111"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-111111?style=flat-square"></a>
</p>

## Start

You need React, Tailwind CSS 4 and [shadcn/ui](https://ui.shadcn.com). New to shadcn? Run `npx shadcn@latest init` first.

Tell your project about Quarry, once:

```bash
npx shadcn@latest registry add "@quarry=https://quarry-ui.vercel.app/r/{name}.json"
```

Then take what you like:

```bash
npx shadcn@latest add @quarry/pull-cord
```

You get one file. Wrap it around anything:

```tsx
import { PullCord } from "@/components/pull-cord";

export default function Page() {
  return (
    <PullCord>
      <main className="min-h-dvh">Tug the cord and the lights come on.</main>
    </PullCord>
  );
}
```

There is no package to keep up to date. Want a green lamp? Open the file and make it green, or pick the colour on [its page](https://quarry-ui.vercel.app/components/pull-cord) and copy the code.

## Try these first

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="https://quarry-ui.vercel.app/components/pull-cord"><img src="public/thumbs/pull-cord.webp" alt="A lamp that switches your theme" width="100%"></a><br>
      <b>Pull it</b><br><sub>A lamp that switches your theme</sub><br><sub><code>@quarry/pull-cord</code></sub>
    </td>
    <td width="33%" valign="top">
      <a href="https://quarry-ui.vercel.app/components/sticker-sheet"><img src="public/thumbs/sticker-sheet.webp" alt="Stickers you can move around" width="100%"></a><br>
      <b>Peel it</b><br><sub>Stickers you can move around</sub><br><sub><code>@quarry/sticker-sheet</code></sub>
    </td>
    <td width="33%" valign="top">
      <a href="https://quarry-ui.vercel.app/components/zip-reveal"><img src="public/thumbs/zip-reveal.webp" alt="A jacket over your hero" width="100%"></a><br>
      <b>Unzip it</b><br><sub>A jacket over your hero</sub><br><sub><code>@quarry/zip-reveal</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <a href="https://quarry-ui.vercel.app/components/lock-code"><img src="public/thumbs/lock-code.webp" alt="A field for one-time codes" width="100%"></a><br>
      <b>Unlock it</b><br><sub>A field for one-time codes</sub><br><sub><code>@quarry/lock-code</code></sub>
    </td>
    <td width="33%" valign="top">
      <a href="https://quarry-ui.vercel.app/components/tape-measure"><img src="public/thumbs/tape-measure.webp" alt="A slider for anything with a size" width="100%"></a><br>
      <b>Stretch it</b><br><sub>A slider for anything with a size</sub><br><sub><code>@quarry/tape-measure</code></sub>
    </td>
    <td width="33%" valign="top">
      <a href="https://quarry-ui.vercel.app/components/paper-shredder"><img src="public/thumbs/paper-shredder.webp" alt="The end of a deleted item" width="100%"></a><br>
      <b>Shred it</b><br><sub>The end of a deleted item</sub><br><sub><code>@quarry/paper-shredder</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <a href="https://quarry-ui.vercel.app/components/wall-calendar"><img src="public/thumbs/wall-calendar.webp" alt="A date picker on the wall" width="100%"></a><br>
      <b>Circle it</b><br><sub>A date picker on the wall</sub><br><sub><code>@quarry/wall-calendar</code></sub>
    </td>
    <td width="33%" valign="top">
      <a href="https://quarry-ui.vercel.app/components/map-menu"><img src="public/thumbs/map-menu.webp" alt="A menu like a road map" width="100%"></a><br>
      <b>Unfold it</b><br><sub>A menu like a road map</sub><br><sub><code>@quarry/map-menu</code></sub>
    </td>
    <td width="33%" valign="top">
      <a href="https://quarry-ui.vercel.app/components/pool-footer"><img src="public/thumbs/pool-footer.webp" alt="A footer with real water" width="100%"></a><br>
      <b>Splash it</b><br><sub>A footer with real water</sub><br><sub><code>@quarry/pool-footer</code></sub>
    </td>
  </tr>
</table>

## What is inside

| | | |
|---|---:|---|
| [**Components**](https://quarry-ui.vercel.app/components) | 51 | Heroes, type, menus, cards, scroll stories, forms, footers and 404 pages |
| [**Templates**](https://quarry-ui.vercel.app/templates) | 24 | Twenty websites that play a 3D film as you scroll, and four working apps |
| [**Backgrounds**](https://quarry-ui.vercel.app/backgrounds) | 35 | Liquid chrome, a marble coast, a rainy window you can wipe |
| [**Loaders**](https://quarry-ui.vercel.app/loaders) | 18 | Small things to watch while something loads |
| [**Design systems**](https://quarry-ui.vercel.app/design) | 78 | How well known brands use colour, type and space, written for AI tools to follow |

We used to have more. In December 2026 we removed 91 components you could find anywhere and spent the time on ones you can't.

**Every component** has real text and links before any canvas loads, stops drawing when it is off screen, holds still for people who ask for less motion, works from the keyboard, and is one file you can read from top to bottom.

## Whole websites

<p align="center">
  <a href="https://quarry-ui.vercel.app/templates"><img alt="Twelve of the twenty scroll websites, among them a café, a hotel, a gym, a student portfolio and a machine shop" src=".github/assets/scroll-sites.jpg" width="100%"></a>
</p>

A café, a hotel, a pizzeria, a night train, trips, a gym, a salon, a dentist, an eye clinic, a fashion house, a florist, a soda, homes, an interior studio, a machine shop, a startup, an event company, a coaching class, a photographer and a student. Each has a menu, real sections and a form, and opens with a 3D film you play by scrolling. The four apps are an AI chat, a file manager, a learning platform and Abyss, an underwater chat.

```bash
npx shadcn@latest add @quarry/long-pour
```

## Ask your AI tool

After the first step above, connect the official shadcn MCP server and ask for things by name. It works in Claude Code, Cursor, VS Code, Codex and others. The steps for each are [on one page](https://quarry-ui.vercel.app/docs/mcp).

> Add the lock code from `@quarry` to my login page.

> Find a footer with water in it from `@quarry` and use my own links.

Rather not set anything up? Press **Copy prompt** or **Open in v0** on any page. The whole library is also listed for machines at [`/llms.txt`](https://quarry-ui.vercel.app/llms.txt).

If you want a scroll website that isn't one of ours, this skill teaches your agent how we make them:

```bash
npx skills add PRODHOSH/quarry-ui --skill 3d-scroll-websites
```

## Run the site yourself

```bash
git clone https://github.com/PRODHOSH/quarry-ui.git
cd quarry-ui
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). It runs without any setup. Sign in and saved items need a free [Supabase](https://supabase.com) project, and [the guide](https://quarry-ui.vercel.app/docs/self-hosting) walks you through it.

<details>
<summary><b>How the site stays fast</b></summary>

<br>

- **Every page is built ahead of time.** Nothing is rendered when you visit, so pages come straight from the edge.
- **Cards play films.** Running forty WebGL scenes in one grid would melt a laptop. Each card shows a still, then a short recording while it is on screen, and drops it again when you scroll past.
- **Files never go stale.** Stills and films have a fingerprint in their address (`npm run media`), so browsers keep them for a year and still get a new one the moment it changes.
- **Pages load when you reach for them.** A card fetches its page when you point at it, not when it scrolls by.
- **Code loads when you read it.** Every source file is coloured ahead of time and kept apart from the page, so a site with sixteen files opens as fast as a button. Templates show a short film first, and the real one starts when you ask for it.
- **One demo, one chunk.** A page only downloads the code of the thing it shows.

</details>

<details>
<summary><b>Where things are</b></summary>

<br>

| Folder | What it holds |
|---|---|
| `registry/quarry` | The components. This is what gets installed |
| `registry/demos` | The previews on the site, one file each |
| `registry.json` | The list of everything, with descriptions and usage |
| `lib/kinds.ts` | Which kind each item belongs to, and the order of the sidebar |
| `lib/rank.ts` | The recommended order and the newest pieces |
| `app` | The site, and the running templates under `app/preview` |
| `public/thumbs`, `public/clips` | The stills and films on the cards |

</details>

## Contributing

Bugs, ideas and new pieces are all welcome, and so are first pull requests.

- **Something broken, or an idea?** [Tell us](https://github.com/PRODHOSH/quarry-ui/issues/new/choose). The forms take a minute.
- **Want to build?** [CONTRIBUTING.md](CONTRIBUTING.md) takes you from a fork to a finished piece. `npm run check` tells you what is missing and how to fix it.
- **Found a security problem?** Please [tell us in private](SECURITY.md).

### The people behind it

<table>
  <tr>
    <td align="center" width="160">
      <a href="https://github.com/PRODHOSH"><img src="https://github.com/PRODHOSH.png?size=120" width="72" alt="PRODHOSH"></a><br>
      <a href="https://github.com/PRODHOSH"><b>PRODHOSH</b></a><br>
      <sub>Creator and maintainer</sub>
    </td>
    <td align="center" width="160">
      <a href="https://claude.com/claude-code"><img src="https://avatars.githubusercontent.com/u/81847?s=120&v=4" width="72" alt="Claude"></a><br>
      <a href="https://claude.com/claude-code"><b>Claude</b></a><br>
      <sub>Pair programmer</sub>
    </td>
    <td align="center" width="160">
      <a href="https://github.com/apps/vercel"><img src="https://avatars.githubusercontent.com/in/8329?s=120&v=4" width="72" alt="Vercel"></a><br>
      <a href="https://github.com/apps/vercel"><b>vercel[bot]</b></a><br>
      <sub>Web analytics setup</sub>
    </td>
    <td align="center" width="160">
      <a href="https://github.com/sanjayontech"><img src="https://github.com/sanjayontech.png?size=120" width="72" alt="sanjayontech"></a><br>
      <a href="https://github.com/sanjayontech"><b>sanjayontech</b></a><br>
      <sub>Hero Card Flight</sub>
    </td>
  </tr>
</table>

## License

[MIT](LICENSE). Use it at work, use it for clients, change anything, no credit needed. Fonts, briefs and packages that belong to other people are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

<p align="center">
  <br>
  If something here made you smile, a star helps other people find it.
</p>
